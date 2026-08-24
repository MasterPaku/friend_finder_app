const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  getPeopleWithActiveActivities,
  discoverUsers,
  usersFromActivities,
  rateUser,
  getUserRatings,
  getRatableUsers

} = require('../controllers/user-controller');
const authMiddleware = require('../middleware/auth-middleware');
const upload = require('../middleware/cloudinary-upload');

/*validate inputs, and validate discover queries */
const validate = require("../middleware/validate");
const Joi = require("joi");

const profileUpdateSchema = {
  body: Joi.object({
    name: Joi.string().max(100),
    surname: Joi.string().max(100).allow(""),
    profilePicture: Joi.string().uri().allow(null, ""),
    major: Joi.string().max(100),
    interests: Joi.array().items(Joi.string().max(64)).min(0).max(5),
    yearOfStudy: Joi.string().max(20).allow(null, ""),  
    age: Joi.number().integer().min(13).max(120).allow(null),
    bio: Joi.string().max(500).allow(null, "")
  }).min(1)
};

const qDiscover = {
  query: Joi.object({
    search: Joi.string().max(64).allow(""),
    limit: Joi.number().integer().min(1).max(100).default(20)
  })
};


const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: User
 *   description: User profile endpoints
 */

/**
 * @swagger
 * /api/user/profile:
 *   get:
 *     summary: Get the logged-in user's profile
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 _id:
 *                   type: string
 *                 email:
 *                   type: string
 *                 name:
 *                   type: string
 *                 surname:
 *                   type: string
 *                 profilePicture:
 *                   type: string
 *                   nullable: true
 *                 major:
 *                   type: string
 *                 interests:
 *                   type: array
 *                   items:
 *                     type: string
 *                 age:
 *                   type: integer
 *                   nullable: true
 *                 bio:
 *                   type: string
 *                   nullable: true
 *                 emailVerified:
 *                   type: boolean
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 */
router.get("/profile", authMiddleware, getProfile);


/**
 * @swagger
 * /api/user/profile:
 *   get:
 *     summary: Get the logged-in user's profile
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 _id:
 *                   type: string
 *                 email:
 *                   type: string
 *                 name:
 *                   type: string
 *                 surname:
 *                   type: string
 *                 profilePicture:
 *                   type: string
 *                   nullable: true
 *                 major:
 *                   type: string
 *                 interests:
 *                   type: array
 *                   items:
 *                     type: string
 *                 age:
 *                   type: integer
 *                   nullable: true
 *                 bio:
 *                   type: string
 *                   nullable: true
 *                 emailVerified:
 *                   type: boolean
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 */
router.put("/profile", authMiddleware, validate(profileUpdateSchema), updateProfile);


// Upload profile picture
router.post("/upload-profile-picture", authMiddleware, upload.single('profilePicture'), uploadProfilePicture);



/**
 * @swagger
 * /api/user/with-active-activities:
 *   get:
 *     summary: List users involved in at least one active activity
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [academic, sports, cultural, social, other]
 *         description: Filter by activity category
 *     responses:
 *       200:
 *         description: Users with activity counts and pagination
 */
router.get("/people", authMiddleware, getPeopleWithActiveActivities);
//this must be people


//Endpoints for the discover modal
/**
 * @swagger
 * /api/user/discover:
 *   get:
 *     summary: Discover users with similar interests
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Optional free-text filter (name/major/interest)
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, minimum: 1, maximum: 100 }
 *     responses:
 *       200:
 *         description: List of suggested users
 */
router.get('/discover', authMiddleware, validate(qDiscover), discoverUsers);

/**
 * @swagger
 * /api/user/from-activities:
 *   get:
 *     summary: Users you may know via shared activities
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, minimum: 1, maximum: 100 }
 *     responses:
 *       200:
 *         description: List of users who share activities with you
 */
router.get('/from-activities', authMiddleware, validate(qDiscover), usersFromActivities);

// adding rationg endpoints

/**
 * @swagger
 * /api/user/{userId}/rate:
 *   post:
 *     summary: Rate a user after participating in an activity together
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the user to rate
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - rating
 *             properties:
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 description: Rating from 1 to 5 stars
 *               comment:
 *                 type: string
 *                 maxLength: 500
 *                 description: Optional comment about the user
 *               activityId:
 *                 type: string
 *                 description: ID of the activity they participated in together
 *     responses:
 *       200:
 *         description: Rating submitted successfully
 */
router.post('/:userId/rate', authMiddleware, rateUser);

/**
 * @swagger
 * /api/user/{userId}/ratings:
 *   get:
 *     summary: Get ratings for a specific user
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: User ratings with pagination
 */
router.get('/:userId/ratings', authMiddleware, getUserRatings);

/**
 * @swagger
 * /api/user/ratable:
 *   get:
 *     summary: Get users that can be rated by the current user
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users that can be rated
 */
router.get('/ratable', authMiddleware, getRatableUsers);

// POST /api/user/:userId/rate - Rate a user
router.post("/:userId/rate", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params
    const { rating, comment, activityId } = req.body
    const raterId = req.user.id

    // Validation
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" })
    }

    // Can't rate yourself
    if (userId === raterId) {
      return res.status(400).json({ message: "You cannot rate yourself" })
    }

    // Find the user to be rated
    const userToRate = await User.findById(userId)
    if (!userToRate) {
      return res.status(404).json({ message: "User not found" })
    }

    // Check if user has already rated this person for this activity
    const existingRatingIndex = userToRate.ratings.findIndex(
      (r) => r.ratedBy.toString() === raterId && (!activityId || r.activityId?.toString() === activityId),
    )

    if (existingRatingIndex !== -1) {
      // Update existing rating
      userToRate.ratings[existingRatingIndex].rating = rating
      userToRate.ratings[existingRatingIndex].comment = comment || ""
      userToRate.ratings[existingRatingIndex].createdAt = new Date()
    } else {
      // Add new rating
      userToRate.ratings.push({
        ratedBy: raterId,
        rating,
        comment: comment || "",
        activityId: activityId || null,
        createdAt: new Date(),
      })
    }

    // Update average rating
    await userToRate.updateAverageRating()

    res.json({
      message: "Rating submitted successfully",
      averageRating: userToRate.averageRating,
      totalRatings: userToRate.totalRatings,
    })
  } catch (error) {
    console.error("Error rating user:", error)
    res.status(500).json({ message: "Failed to submit rating" })
  }
})

// GET /api/user/:userId/ratings - Get user's ratings
router.get("/:userId/ratings", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params

    const user = await User.findById(userId)
      .populate("ratings.ratedBy", "name surname profilePicture")
      .populate("ratings.activityId", "title category")

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({
      averageRating: user.averageRating,
      totalRatings: user.totalRatings,
      ratings: user.ratings,
    })
  } catch (error) {
    console.error("Error fetching ratings:", error)
    res.status(500).json({ message: "Failed to fetch ratings" })
  }
})




module.exports = router;
