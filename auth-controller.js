
// auth-controller.js
const User = require('../models/user');
const Session = require('../models/session');
const AuditLog = require('../models/audit-log');
const { generateToken } = require('../utils/token');
const bcrypt = require("bcryptjs");
const VerificationRequest = require("../models/verification-request");
const MAX_ATTEMPTS = 5;
const LOCK_TIME = 30 * 60 * 1000; // 30 minutes
const { sendResetCode: sendEmailCode, sendVerificationEmail} = require('../utils/emails');
const crypto = require('crypto');


// Step 1: Register request (store in verification collection)
/* Edward Clements: Step 1 of registration.
   Validates UP student email, checks for existing or pending accounts,
   and creates a new verification request with a hashed password and token.
   Sends a verification email to confirm ownership of the address. */
const register = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const emailRegex = /^.*@tuks\.co\.za$/i;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Please use a valid UP email address (@tuks.co.za)" });
    }

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Check if there’s a pending verification request
    let pending = await VerificationRequest.findOne({ email });

    if (pending) {
      if (pending.isVerified) {
        // Already verified → frontend can skip popup
        return res.status(200).json({ message: "Email already verified", isVerified: true });
      } else if (pending.verificationTokenExpiry < Date.now()) {
        // Token expired → delete old request so new one can be created
        await VerificationRequest.deleteOne({ _id: pending._id });
        pending = null;
      } else {
        // Pending and not expired → frontend should show popup
        return res.status(400).json({ message: "Verification already sent. Check your inbox.", isVerified: false });
      }
    }

    // Create new verification request
    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenExpiry = Date.now() + 24 * 60 * 60 * 1000; // 24h

    const request = new VerificationRequest({
      email,
      password: hashedPassword,
      verificationToken,
      verificationTokenExpiry,
      isVerified: false,
    });

    await request.save();
    await sendVerificationEmail(email, verificationToken);

    res.status(201).json({ message: "Verification email sent. Please check your inbox.", isVerified: false });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Step 2: Verify email (activate request, still not user yet)
/* Edward Clements: Step 2 of registration.
   Handles email verification by validating the token,
   checking for expiry, and marking the request as verified.
   Returns a temporary token so onboarding can proceed. */
const verifyEmail = async (req, res) => {
  const { token } = req.query;

  if (!token) return res.status(400).json({ message: "Token required" });

  try {
    const request = await VerificationRequest.findOne({ verificationToken: token });

    if (!request) {
      return res.status(400).json({ message: "Invalid token" });
    }

    // Check if token is expired
    if (request.verificationTokenExpiry < Date.now()) {
      // Delete the expired request
      await request.deleteOne();
      return res.status(400).json({ message: "Token expired. Please request a new verification email." });
    }

    // Mark as verified
    request.isVerified = true;
    // Optional: you can clear the token and expiry or just leave it for record
    request.verificationToken = undefined;
    request.verificationTokenExpiry = undefined;

    await request.save();

    // Generate a temporary token for the verification process
    const tempToken = generateToken('temp_' + request._id);

    res.json({ 
      message: "Email verified. Please complete onboarding.",
      token: tempToken,
      verificationComplete: true
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Step 3: Finalize registration → now save to User collection
/* Edward Clements: Step 3 of registration.
   Converts a verified signup request into a permanent User,
   creates a session, saves an audit log entry,
   and issues an authentication token for the new account. */
const finalizeRegistration = async (req, res) => {
  const { email, name, surname, yearOfStudy, major, interests } = req.body;

  try {
    const request = await VerificationRequest.findOne({ email, isVerified: true });
    if (!request) return res.status(400).json({ message: "No verified signup found" });

    // Create actual user
    const user = new User({
      email,
      passwordHash: request.password, 
      name,
      surname,
      yearOfStudy,
      major,
      interests,
      emailVerified: true,
    });

    await user.save();

    // Clean up request
    await VerificationRequest.deleteOne({ _id: request._id });

    const token = generateToken(user._id);
    
    // CREATE SESSION
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
    await new Session({ user: user._id, token, expiresAt }).save();

    await new AuditLog({
      user: user._id,
      action: "User completed registration",
    }).save();

    res.json({ message: "Registration complete", user, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* Edward Clements: Login endpoint. 1st version.
   Validates credentials, enforces email verification,
   applies lockouts after failed attempts, and resets counters on success.
   Creates a session, logs the action, and returns the token only. */
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found' });

    // Check if email is verified
    if (!user.emailVerified) {
      return res.status(403).json({ 
        message: 'Please verify your email before logging in',
        needsVerification: true 
      });
    }

    // Check if user is currently locked
    if (user.lockUntil && user.lockUntil > Date.now()) {
      return res.status(403).json({ message: 'Account locked. Try later.' });
    }

    const match = await user.comparePassword(password);
    if (!match) {
      user.failedLoginAttempts += 1;

      // Lock account if max attempts reached
      if (user.failedLoginAttempts >= MAX_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME);
        await user.save();
        return res.status(403).json({ message: 'Account locked due to too many failed attempts.' });
      }

      await user.save();
      return res.status(400).json({ message: 'Incorrect password' });
    }
//  Moderation gates (ban = permanent, suspension = time-boxed)
    const now = new Date();
    if (user.banned) {
      return res.status(403).json({
        message: 'Account is banned.',
        reason: user.banReason || undefined
      });
    }
    if (user.suspendedUntil) {
      const until = user.suspendedUntil instanceof Date
        ? user.suspendedUntil
        : new Date(user.suspendedUntil);
      if (!Number.isNaN(+until) && until > now) {
        return res.status(403).json({
          message: `Account is suspended until ${until.toISOString()}`,
          until
        });
      }
      // auto-clear if expired
      if (!Number.isNaN(+until) && until <= now) {
        user.suspendedUntil = null;
      }
    }


    // Successful login → reset failed attempts & lock
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = generateToken(user._id);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
    await new Session({ user: user._id, token, expiresAt }).save();
    await new AuditLog({ user: user._id, action: 'User logged in' }).save();

    // Return both token AND user data
    res.json({ 
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        surname: user.surname,
        major: user.major,
        interests: user.interests,
        yearOfStudy: user.yearOfStudy,
        age: user.age,
        bio: user.bio,
        profilePicture: user.profilePicture
      }
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const logout = async (req, res) => {
  try {
    await Session.deleteMany({ user: req.user._id });
    await new AuditLog({ user: req.user._id, action: 'User logged out' }).save();
    res.json({ message: 'Logged out' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Michael de Greeve
// PASSWORD RESET CODE

// Generate 6-digit code
const generateResetCode = () => Math.floor(100000 + Math.random() * 900000).toString();

// Sends a password reset code to the user's email
// stores the 6-digit code in the database with expiration time,
const sendResetCode = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email required' }); // Check for empty field

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' }); // Searching for email in DB

    const resetCode = generateResetCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes duration for code

    user.passwordResetCode = resetCode;
    user.passwordResetExpires = expiresAt; 
    await user.save(); // Save code and expire time to DB

    await sendEmailCode(email, resetCode);
    await new AuditLog({ user: user._id, action: 'Password reset code sent' }).save();  // Send code to email and log

    res.json({ message: 'Reset code sent successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Checks if the code matches what was sent and is still within the 15-minute window
const verifyResetCode = async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ message: 'Email and code required' });

  try { // Find user with matching email and valid code
    const user = await User.findOne({ 
      email,
      passwordResetCode: code,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired code' });

    res.json({ message: 'Code verified successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//  Updates the password, clears reset code fields, and unlocks the account
const resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    return res.status(400).json({ message: 'Email, code, and new password required' });
  }

  if (newPassword.length < 8) { // Validate password length
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  try {
    const user = await User.findOne({   // Find user with valid reset code that hasn't expired
      email,
      passwordResetCode: code,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired code' });

    user.passwordHash = newPassword; // Will be hashed by pre-save hook
    user.passwordResetCode = null; // Clear Reset stuff
    user.passwordResetExpires = null;
    user.failedLoginAttempts = 0; // Reset failed attempts
    user.lockUntil = null; // Unlock account
    await user.save();

    // Log successful password reset
    await new AuditLog({ user: user._id, action: 'Password reset successfully' }).save();

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Michael de Greeve
// EMAIL VERIFICATION CODE - I don't think this is being used by Edward. Could remove?

// Generate verification token 
const generateVerificationToken = () => crypto.randomBytes(32).toString('hex');


// Resend verification email
const resendVerification = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email required' });

  try {
    const user = await User.findOne({ email, emailVerified: false });
    if (!user) {
      return res.status(404).json({ message: 'User not found or already verified' });
    }

    const verificationToken = generateVerificationToken();
    const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = tokenExpires;
    await user.save();

    await sendVerificationEmail(email, verificationToken);

    res.json({ message: 'Verification email resent successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { 
  register, 
  finalizeRegistration,
  login, 
  logout, 
  sendResetCode, 
  verifyResetCode, 
  resetPassword,
  verifyEmail,
  resendVerification
};

