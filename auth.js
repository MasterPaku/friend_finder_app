const express = require('express');
const { 
  register, 
  login, 
  logout, 
  sendResetCode, 
  verifyResetCode, 
  resetPassword,
  verifyEmail,
  resendVerification,
  finalizeRegistration,
} = require('../controllers/auth-controller');
const authMiddleware = require('../middleware/auth-middleware');

/* strong input validation for auth flows */
const validate = require("../middleware/validate");
const Joi = require("joi");

const email = Joi.string().email().max(254);
const password = Joi.string().min(8).max(128);
const code = Joi.string().length(6).pattern(/^\d{6}$/);

const registerSchema = { body: Joi.object({ email: email.required(), password: password.required() }) };
const finalizeSchema = {
  body: Joi.object({
    email: email.required(),
    name: Joi.string().max(100).required(),
    surname: Joi.string().max(100).allow(""),
    yearOfStudy: Joi.number().integer().min(1).max(10).required(),
    major: Joi.string().max(100).required(),
    interests: Joi.array().items(Joi.string().max(64)).min(1).max(5).required(),
  })
};
const loginSchema = { body: Joi.object({ email: email.required(), password: password.required() }) };
const sendResetSchema = { body: Joi.object({ email: email.required() }) };
const verifyResetSchema = { body: Joi.object({ email: email.required(), code: code.required() }) };
const resetSchema = { body: Joi.object({ email: email.required(), code: code.required(), newPassword: password.required() }) };
const resendSchema = { body: Joi.object({ email: email.required() }) };


const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Start registration (email + password only, sends verification email)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *               password:
 *                 type: string
 *                 example: StrongPass123!
 *     responses:
 *       201:
 *         description: Verification email sent
 *       400:
 *         description: User already exists or request already pending
 */
router.post("/register", validate(registerSchema), register);

/**
 * @swagger
 * /api/auth/finalize-registration:
 *   post:
 *     summary: Finalize registration after email verification (profile + interests)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, name, yearOfStudy, major, interests]
 *             properties:
 *               email:
 *                 type: string
 *               name:
 *                 type: string
 *               surname:
 *                 type: string
 *               yearOfStudy:
 *                 type: string
 *               major:
 *                 type: string
 *               interests:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Registration finalized, user created
 *       400:
 *         description: Verification not completed
 */
router.post("/finalize-registration", validate(finalizeSchema), finalizeRegistration);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *               password:
 *                 type: string
 *                 example: StrongPass123!
 *     responses:
 *       200:
 *         description: Successful login
 *       400:
 *         description: Incorrect email or password
 */
router.post("/login", validate(loginSchema), login);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *               password:
 *                 type: string
 *                 example: StrongPass123!
 *     responses:
 *       200:
 *         description: Successful login
 *       400:
 *         description: Incorrect email or password
 */
router.post("/login", login);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout a user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
router.post("/send-reset-code", validate(sendResetSchema), sendResetCode);

// Password reset routes

/**
 * @swagger
 * /api/auth/send-reset-code:
 *   post:
 *     summary: Send password reset code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *     responses:
 *       200:
 *         description: Reset code sent successfully
 *       404:
 *         description: User not found
 */
router.post("/verify-reset-code", validate(verifyResetSchema), verifyResetCode);

/**
 * @swagger
 * /api/auth/verify-reset-code:
 *   post:
 *     summary: Verify password reset code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, code]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *               code:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Code verified successfully
 *       400:
 *         description: Invalid or expired code
 */
router.post("/reset-password", validate(resetSchema), resetPassword);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password with verified code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, code, newPassword]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *               code:
 *                 type: string
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 example: NewStrongPass123!
 *     responses:
 *       200:
 *         description: Password reset successfully
 *       400:
 *         description: Invalid or expired code
 */
router.post("/resend-verification", validate(resendSchema), resendVerification);

/**
 * @swagger
 * /api/auth/verify-email:
 *   get:
 *     summary: Verify email address from verification link
 *     tags: [Auth]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid or expired token
 */
router.get("/verify-email", verifyEmail);

/**
 * @swagger
 * /api/auth/resend-verification:
 *   post:
 *     summary: Resend verification email
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: yourname@tuks.co.za
 *     responses:
 *       200:
 *         description: Verification email resent
 *       404:
 *         description: User not found or already verified
 */
router.post("/resend-verification", resendVerification);


module.exports = router;
