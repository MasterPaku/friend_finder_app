// routes/interest.js
const express = require('express');
const { getInterests, seedInterests } = require('../controllers/interest-controller');
const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Interests
 *   description: Master data for Interests (read-only for clients)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Interest:
 *       type: object
 *       required: [code, name]
 *       properties:
 *         _id:
 *           type: string
 *         code:
 *           type: string
 *           description: Machine-stable identifier (lowercase, unique)
 *           example: basketball
 *         name:
 *           type: string
 *           description: UI label
 *           example: Basketball
 *         description:
 *           type: string
 *         isActive:
 *           type: boolean
 *           default: true
 *         createdOn:
 *           type: string
 *           format: date-time
 *         updatedOn:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/interest/getAll:
 *   get:
 *     summary: Get interests (search & paginate)
 *     tags: [Interests]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: onlyActive
 *         schema: { type: boolean, default: true }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200:
 *         description: Paginated interests
 */
router.get('/getAll', getInterests);

/**
 * @swagger
 * /api/interest/seed:
 *   post:
 *     summary: Bulk upsert interests (admin / internal)
 *     description: Upserts by `code`. Requires `x-api-key` header to match server MASTER_API_KEY.
 *     tags: [Interests]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   $ref: '#/components/schemas/Interest'
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         schema: { type: string }
 *         required: true
 *     responses:
 *       200: { description: Seed complete }
 *       401: { description: Unauthorized }
 */
router.post('/seed', seedInterests);

module.exports = router;