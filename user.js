// user.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/* Edward Clements: The User schema represents a registered user in the system and stores
   essential account and profile information. Each user must have a UP email address that 
   is unique and validated to belong to the correct domain. Additional profile details include 
   the user's name, surname, major, interests, year of study, age, bio, and a profile picture 
   URL. The schema also tracks whether the email has been verified and keeps basic metadata 
   like account creation date and login security fields (failed login attempts, temporary lock). 
   This schema is stored in the 'mstr_Users' collection to match the existing database structure. 
   The password hashing, profile picture and email reset was not added by me.
   */

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    validate: {
      validator: (v) => /^.*@tuks\.co\.za$/i.test(v),
      message: props => `${props.value} is not a valid UP email!`
    }
  },
  passwordHash: { type: String, required: true },
  name: { type: String, default: null },
  surname: { type: String, default: null },
  profilePicture: {
    url: { type: String, default: null },        // Cloudinary URL
    publicId: { type: String, default: null },   // Cloudinary public ID for deletion
    uploadedAt: { type: Date, default: null }    // When it was uploaded
  },
  major: { type: String, default: null },
  interests: [{ type: String }],
  yearOfStudy: { type: String, default: null },
  age: { type: Number, default: null },
  bio: { type: String, default: null },
  emailVerified: { type: Boolean, default: false },
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  passwordResetCode: { type: String, default: null },
  passwordResetExpires: { type: Date, default: null },
  ratings: [
      {
        ratedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, default: "" },
        activityId: { type: mongoose.Schema.Types.ObjectId, ref: "Activity" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    averageRating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
  // extend the User model with moderation fields + role
  role: {
  type: String,
  enum: ['user', 'moderator', 'admin'],
  default: 'user'
  },
  suspendedUntil: { type: Date, default: null },
  banned: { type: Boolean, default: false },
  banReason: { type: String, default: null },
  strikeCount: { type: Number, default: 0 },
  moderationNotes: { type: String, default: null }
}, { 
  collection: 'mstr_Users',
  timestamps: true
});

// Hash password before saving
const BCRYPT_PREFIX_RE = /^\$2[aby]\$\d{2}\$/; // matches $2a$, $2b$, or $2y$ bcrypt hashes

userSchema.pre('save', async function (next) {
  try {
    if (!this.isModified('passwordHash')) return next();

    const val = this.passwordHash;

    // If it already looks like a bcrypt hash, skip re-hashing
    if (typeof val === 'string' && BCRYPT_PREFIX_RE.test(val)) {
      return next();
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    this.passwordHash = await bcrypt.hash(String(val), salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare password
userSchema.methods.comparePassword = async function(password) {
  return bcrypt.compare(password, this.passwordHash);
};

//Adds a simple index for interests
userSchema.index({ interests: 1 });
userSchema.index({ name: 'text', major: 'text' }); // for search if you enable $text later


userSchema.methods.updateAverageRating = function () {
  const totalRatings = this.ratings.length
  const sumRatings = this.ratings.reduce((sum, r) => sum + r.rating, 0)
  this.averageRating = totalRatings > 0 ? (sumRatings / totalRatings).toFixed(1) : 0
  this.totalRatings = totalRatings
  return this.save()
}



module.exports = mongoose.model('User', userSchema);