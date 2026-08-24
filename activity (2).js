const express = require("express");
const {
  getActivities,
  getActivityById,
  updateActivity,
  deleteActivity,
  joinActivity,
  leaveActivity,
  createActivity,
  getUserActivities,
  sendJoinRequest,
  cancelJoinRequest,
  acceptJoinRequest,
  rejectJoinRequest,
  requestToJoin,
  decideJoinRequest,
  getJoinRequests,
} = require("../controllers/activity-controller");
const authMiddleware = require("../middleware/auth-middleware");

/* validate IDs, body fields, and queries; protect create with auth */
const validate = require("../middleware/validate");
const Joi = require("joi");
const mongoose = require("mongoose");

const objectId = Joi.string().custom((v, helpers) =>
  mongoose.isValidObjectId(v) ? v : helpers.error("any.invalid")
);

const validCategories = [
  "sports",
  "study groups",
  "social events",
  "gaming",
  "fitness",
  "food & dining",
  "academic",
  "cultural",
  "other"
];


const activityBody = Joi.object({
  title: Joi.string().max(200).required(),
  description: Joi.string().max(1000).required(),
  category: Joi.string().valid(...validCategories).required(),
  location: Joi.string().max(200).allow(""),
  startDate: Joi.string().isoDate().required(),
  startTime: Joi.string().pattern(/^\d{2}:\d{2}$/).allow(""),
  endDate: Joi.string().isoDate().allow(""),
  endTime: Joi.string().pattern(/^\d{2}:\d{2}$/).allow(""),
  maxParticipants: Joi.number().integer().min(1).max(1000).default(10),
  tags: Joi.array().items(Joi.string().max(50)).default([])
});

const qPaginate = Joi.object({
  category: Joi.string().valid(...validCategories),
  status: Joi.string().valid("active","cancelled","completed"),
  createdBy: objectId,
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});

const qMine = Joi.object({
  status: Joi.string().valid("active","cancelled","completed"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});

const qUserActivities = Joi.object({
  status: Joi.string().valid("active","cancelled","completed"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});

const pId = Joi.object({ id: objectId.required() });
const pUserId = Joi.object({ userId: objectId.required() });


const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Activities
 *   description: Activity management endpoints
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Activity:
 *       type: object
 *       required:
 *         - title
 *         - description
 *         - category
 *         - startDate
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated activity ID
 *         title:
 *           type: string
 *           maxLength: 200
 *           description: Activity title
 *         description:
 *           type: string
 *           maxLength: 1000
 *           description: Activity description
 *         category:
 *           type: string
 *           enum: [academic, social, sports, cultural, other]
 *           description: Activity category
 *         location:
 *           type: string
 *           maxLength: 200
 *           description: Activity location
 *         startDate:
 *           type: string
 *           format: date
 *           description: Activity start date
 *         startTime:
 *           type: string
 *           description: Start time in HH:mm format
 *         endDate:
 *           type: string
 *           format: date
 *           description: Activity end date
 *         endTime:
 *           type: string
 *           description: End time in HH:mm format
 *         maxParticipants:
 *           type: integer
 *           minimum: 1
 *           maximum: 1000
 *           description: Maximum number of participants
 *         currentParticipants:
 *           type: integer
 *           minimum: 0
 *           description: Current number of participants
 *         createdBy:
 *           type: string
 *           description: User ID of the creator
 *         participants:
 *           type: array
 *           items:
 *             type: string
 *           description: Array of participant user IDs
 *         status:
 *           type: string
 *           enum: [active, cancelled, completed]
 *           description: Activity status
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *             maxLength: 50
 *           description: Activity tags
 *         createdOn:
 *           type: string
 *           format: date-time
 *         updateOn:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/activity/create:
 *   post:
 *     summary: Create a new activity
 *     tags: [Activities]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Activity'
 *     responses:
 *       201:
 *         description: Activity created successfully
 *       400:
 *         description: Bad request
 */
router.post("/create", createActivity);


/**
 * @swagger
 * /api/activity/getAll:
 *   get:
 *     summary: Get all activities with optional filtering
 *     tags: [Activities]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [academic, social, sports, cultural, volunteer, other]
 *         description: Filter by category
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, cancelled, completed]
 *         description: Filter by status
 *       - in: query
 *         name: createdBy
 *         schema:
 *           type: string
 *         description: Filter by creator user ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: List of activities
 */

router.get("/getAll", validate({ query: qPaginate }), getActivities);


/**
 * @swagger
 * /api/activity/update/{id}:
 *   put:
 *     summary: Update an activity (organizer only)
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Activity'
 *     responses:
 *       200:
 *         description: Activity updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only organizer can update activity
 *       404:
 *         description: Activity not found
 */

router.put("/update/:id", authMiddleware, validate({ params: pId, body: activityBody }), updateActivity);


/**
 * @swagger
 * /api/activity/delete/{id}:
 *   delete:
 *     summary: Delete an activity (organizer only)
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: Activity deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only organizer can delete activity
 *       404:
 *         description: Activity not found
 */

router.delete("/delete/:id", authMiddleware, validate({ params: pId }), deleteActivity);


/**
 * @swagger
 * /api/activity/join/{id}:
 *   post:
 *     summary: Join an activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: Successfully joined activity
 *       400:
 *         description: Cannot join activity (already joined, full, or inactive)
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Activity not found
 */

router.post("/join/:id", authMiddleware, validate({ params: pId }), joinActivity);


/**
 * @swagger
 * /api/activity/leave/{id}:
 *   post:
 *     summary: Leave an activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: Successfully left activity
 *       400:
 *         description: Not a participant in this activity
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Activity not found
 */

router.post("/leave/:id", authMiddleware, validate({ params: pId }), leaveActivity);

/**
 * @swagger
 * /api/activity/mine:
 *   get:
 *     summary: Get current user's activities
 *     description: Returns activities where the authenticated user is the creator or a participant
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, cancelled, completed]
 *         description: Filter activities by status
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
 *         description: List of user's activities with pagination metadata
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 activities:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Activity'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     itemsPerPage:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/mine", authMiddleware, validate({ query: qMine }), getUserActivities);


/**
 * @swagger
 * /api/activity/user/{userId}:
 *   get:
 *     summary: Get all activities another user is involved in
 *     description: Returns activities where the specified user is the creator (`createdBy`) or a participant.
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB ObjectId of the user
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, cancelled, completed]
 *         description: Filter activities by status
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
 *         description: List of activities with pagination metadata
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 activities:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Activity'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     itemsPerPage:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.get("/user/:userId", authMiddleware, getUserActivities)

/**
 * @swagger
 * /api/activity/{activityId}/requests:
 *   post:
 *     tags: [Activity]
 *     summary: Submit a join request
 *     description: Creates a pending join request for an activity.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: activityId
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *                 maxLength: 300
 *           example:
 *             message: "Hey, I’d love to join!"
 *     responses:
 *       201:
 *         description: Request submitted
 *       400:
 *         description: Already joined / already requested / organizer cannot request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Activity not found
 */
router.post('/:activityId/requests', authMiddleware, requestToJoin);

/**
 * @swagger
 * /api/activity/{activityId}/requests:
 *   get:
 *     tags: [Activity]
 *     summary: List pending join requests (organizer only)
 *     description: Returns pending join requests for the activity owned by the current user.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: activityId
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 requests:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/JoinRequest'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not the organizer)
 *       404:
 *         description: Activity not found
 */
router.get('/:activityId/requests', authMiddleware, getJoinRequests);

/**
 * @swagger
 * /api/activity/{activityId}/requests/{requestId}/decide:
 *   post:
 *     tags: [Activity]
 *     summary: Accept or reject a join request (organizer only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: activityId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action]
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [accept, reject]
 *           example:
 *             action: "accept"
 *     responses:
 *       200:
 *         description: Request accepted/rejected
 *       400:
 *         description: Invalid action / already decided / full
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not the organizer)
 *       404:
 *         description: Activity or request not found
 */
router.post('/:activityId/requests/:requestId/decide', authMiddleware, decideJoinRequest);



router.get("/user/:userId", authMiddleware,
  validate({ params: pUserId, query: qUserActivities }),
  getUserActivities
);


/**
 * @swagger
 * /api/activity/accept-join-request/{id}:
 *   post:
 *     summary: Accept a join request (organizer only)
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: ID of the user whose request to accept
 *     responses:
 *       200:
 *         description: Join request accepted successfully
 *       400:
 *         description: Cannot accept request (no pending request, activity full)
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only organizer can accept join requests
 *       404:
 *         description: Activity not found
 */
router.post("/accept-join-request/:id", authMiddleware, acceptJoinRequest);

/**
 * @swagger
 * /api/activity/reject-join-request/{id}:
 *   post:
 *     summary: Reject a join request (organizer only)
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: ID of the user whose request to reject
 *     responses:
 *       200:
 *         description: Join request rejected successfully
 *       400:
 *         description: No pending join request found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only organizer can reject join requests
 *       404:
 *         description: Activity not found
 */
router.post("/reject-join-request/:id", authMiddleware, rejectJoinRequest);

/**
 * @swagger
 * /api/activity/join-requests/{id}:
 *   get:
 *     summary: Get all join requests for an activity (organizer only)
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: List of join requests with user details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 joinRequests:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       userId:
 *                         type: string
 *                       name:
 *                         type: string
 *                       avatar:
 *                         type: string
 *                       year:
 *                         type: string
 *                       major:
 *                         type: string
 *                       requestedAt:
 *                         type: string
 *                         format: date-time
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only organizer can view join requests
 *       404:
 *         description: Activity not found
 */
router.get("/join-requests/:id", authMiddleware, getJoinRequests);


/**
 * @swagger
 * /api/activity/join-request/{id}:
 *   post:
 *     summary: Send a join request for an activity
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: Join request sent successfully
 *       400:
 *         description: Cannot send join request (already sent, already joined, or activity full)
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Activity not found
 */
router.post("/join-request/:id", authMiddleware, sendJoinRequest);

/**
 * @swagger
 * /api/activity/cancel-join-request/{id}:
 *   post:
 *     summary: Cancel a pending join request
 *     tags: [Activities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity ID
 *     responses:
 *       200:
 *         description: Join request cancelled successfully
 *       400:
 *         description: No pending join request found
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Activity not found
 */
router.post("/cancel-join-request/:id", authMiddleware, cancelJoinRequest);

router.get("/:id", getActivityById);

module.exports = router
