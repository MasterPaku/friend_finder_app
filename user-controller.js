const User = require("../models/user")
const AuditLog = require("../models/audit-log")
const cloudinary = require("../config/cloudinary")

const mongoose = require("mongoose")
const Activity = mongoose.models.Activity || require("../models/activity")
const Interest = require("../models/interest")

/* Edward Clements: Fetches the user currently logged in.
 */
const getProfile = async (req, res) => {
  res.json(req.user)
}

/* Edward Clements: Updates the profile of the authenticated user.
   Accepts fields like name, surname, major, interests, age, bio, and yearOfStudy.
   Only updates fields that have changed, saves the user document, and logs
   the update in AuditLog for accountability. Storing the profile pictue wasn't handled 
   by me from the start.
   */
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    let hasChanges = false
    const updatableFields = ["name", "surname", "major", "interests", "age", "bio", "yearOfStudy"]

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined && req.body[field] !== user[field]) {
        user[field] = req.body[field]
        hasChanges = true
      }
    })

    if (hasChanges) {
      await user.save()
      await new AuditLog({ user: user._id, action: "Profile updated" }).save()
    }

    res.json(user)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// Michael de Greeve

const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      // Check if a file was actually uploaded
      return res.status(400).json({ message: "No file uploaded" })
    }
    // Find the user in database
    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    // Delete old image from Cloudinary if it exists
    if (user.profilePicture?.publicId) {
      try {
        await cloudinary.uploader.destroy(user.profilePicture.publicId) // Remove previous profile picture
      } catch (err) {
        console.warn("Could not delete old image from Cloudinary:", err.message)
      }
    }

    // Upload new image to Cloudinary with transformations
    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "friend-finder/profile-pictures", // Organize images in folder
            public_id: `user_${user._id}_${Date.now()}`, // Unique filename with timestamp
            transformation: [
              { width: 400, height: 400, crop: "fill", gravity: "face" }, // Crop to square, focus on face
              { quality: "auto", fetch_format: "auto" }, // Optimize file size and format
            ],
          },
          (error, result) => {
            if (error) reject(error)
            else resolve(result)
          },
        )
        .end(req.file.buffer) // Upload from memory buffer
    })

    // Update user document with new profile picture details
    user.profilePicture = {
      url: uploadResult.secure_url, // HTTPS URL for the image
      publicId: uploadResult.public_id, // Cloudinary ID for future deletion
      uploadedAt: new Date(), // Track when image was uploaded
    }
    await user.save()
    await new AuditLog({
      // Log the profile picture update action
      user: user._id,
      action: "Profile picture updated",
    }).save()

    // Return success response with image URL and user data
    res.json({
      message: "Profile picture uploaded successfully",
      profilePicture: user.profilePicture.url,
      user: user,
    })
  } catch (err) {
    console.error("Upload error:", err)
    res.status(500).json({ message: err.message })
  }
}

//Returns distinct users who are involved in at least one ACTIVE activity
const getPeopleWithActiveActivities = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12))
    const skip = (page - 1) * limit

    const { category, q } = req.query

    //filter activities by active status
    const match = { status: "active" }
    //filter by any other category
    if (category) match.category = category

    const userCollection = User.collection.name

    const pipeline = [
      { $match: match },
      { $project: { userIds: { $setUnion: [["$createdBy"], "$participants"] } } },
      { $unwind: "$userIds" },
      //group each userID and count how many activities they appear in
      { $group: { _id: "$userIds", activityCount: { $sum: 1 } } },
      {
        //join user details from the user collections
        $lookup: {
          //returns an array
          from: userCollection,
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      //create a single document instead of a array
      { $unwind: "$user" },

      // Sort by most involved
      { $sort: { activityCount: -1, _id: 1 } },

      // Paginate and compute total
      {
        $facet: {
          data: [{ $skip: skip }, { $limit: limit }],
          total: [{ $count: "count" }],
        },
      },
    ]

    const agg = await Activity.aggregate(pipeline)
    const data = agg[0]?.data ?? []
    const total = agg[0]?.total?.[0]?.count ?? 0

    //create clean people objects
    const people = data.map((doc) => ({
      _id: doc.user._id,
      name: doc.user.name,
      surname: doc.user.surname,
      email: doc.user.email,
      avatar: (doc.user.profilePicture && doc.user.profilePicture.url) || doc.user.avatar,
      bio: doc.user.bio,
      interests: doc.user.interests,
      yearOfStudy: doc.user.yearOfStudy,
      major: doc.user.major,
      activityCount: doc.activityCount,
      averageRating: doc.user.averageRating || 0,
      totalRatings: doc.user.totalRatings || 0,
    }))

    //send response
    res.json({
      people,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit,
      },
    })
  } catch (err) {
    console.error("getPeopleWithActiveActivities error:", err)
    res.status(500).json({ message: err.message || "Internal Server Error" })
  }
}

//Daniel Wako
// Normalize helper
function normalizeInterest(i) {
  return String(i).trim().toLowerCase().replace(/\s+/g, "_")
}

// Build a code => displayName map (only once per request)
async function buildInterestMap() {
  const items = await Interest.find({ isActive: true }).select("code name").lean()
  const map = new Map()
  for (const it of items) {
    // Ensure codes are normalized for safe matching
    map.set(normalizeInterest(it.code), it.name || it.code)
  }
  return map
}

/**
 * Utility to shape a user document for the Discover UI.
 * Adjust if your front-end expects different names.
 */
function mapUser(u, { currentUserInterests = [], sharedActTitles = [], interestMap } = {}) {
  const interests = Array.isArray(u.interests) ? u.interests : []

  const mutualInterests = currentUserInterests.length
    ? interests.filter((i) => currentUserInterests.map(normalizeInterest).includes(normalizeInterest(i))).length
    : 0

  // Map codes/names -> displayNames via interestMap (fallback to the raw value)
  const interestNames = interests.map((i) => {
    const key = normalizeInterest(i)
    return (interestMap && interestMap.get(key)) || i
  })

  return {
    _id: u._id,
    name: [u.name, u.surname].filter(Boolean).join(" "),
    profilePicture: u.profilePicture?.url || null,
    age: u.age ?? null,
    yearOfStudy: u.yearOfStudy ?? null,
    major: u.major ?? null,
    bio: u.bio ?? null,
    interests: u.interests || [], // raw values (codes or names)
    interestNames, // pretty labels for UI
    mutualInterests,
    sharedActivities: sharedActTitles.length ? sharedActTitles : undefined,
  }
}

/**
 * GET /api/user/discover
 * Suggest users by overlapping interests (excluding self).
 */
const discoverUsers = async (req, res, next) => {
  try {
    const me = await User.findById(req.user._id).lean()
    if (!me) return res.status(404).json({ message: "Current user not found" })

    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "20", 10), 1), 100)
    const search = (req.query.search || "").trim().toLowerCase()

    const q = { _id: { $ne: me._id }, interests: { $exists: true, $ne: [] } }
    if (search) {
      q.$or = [
        { name: { $regex: search, $options: "i" } },
        { major: { $regex: search, $options: "i" } },
        { interests: { $elemMatch: { $regex: search, $options: "i" } } },
      ]
    }

    // ✅ build map INSIDE the async handler
    const interestMap = await buildInterestMap()

    const candidates = await User.find(q)
      .select("_id name surname profilePicture major interests yearOfStudy age bio")
      .limit(500)
      .lean()

    const myInterests = Array.isArray(me.interests) ? me.interests : []
    const items = candidates
      .map((u) => mapUser(u, { currentUserInterests: myInterests, interestMap }))
      .sort((a, b) => (b.mutualInterests || 0) - (a.mutualInterests || 0))
      .slice(0, limit)

    res.json({ items, total: items.length })
  } catch (err) {
    next(err)
  }
}

/**
 * GET /api/user/from-activities
 * Users who share activities with you (via participants/organizer)
 */
const usersFromActivities = async (req, res, next) => {
  try {
    const meId = req.user._id
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "20", 10), 1), 100)
    const search = (req.query.search || "").trim().toLowerCase()

    // ✅ build map INSIDE the async handler
    const interestMap = await buildInterestMap()

    const myActs = await Activity.find({
      $or: [{ organizer: meId }, { participants: meId }],
    })
      .select("_id title organizer participants")
      .lean()

    if (!myActs.length) return res.json({ items: [], total: 0 })

    const titleByActId = new Map(myActs.map((a) => [String(a._id), a.title || "Activity"]))
    const peerIds = new Set()
    for (const a of myActs) {
      ;(a.participants || []).forEach((pid) => {
        if (String(pid) !== String(meId)) peerIds.add(String(pid))
      })
      if (a.organizer && String(a.organizer) !== String(meId)) peerIds.add(String(a.organizer))
    }
    if (!peerIds.size) return res.json({ items: [], total: 0 })

    const uq = { _id: { $in: Array.from(peerIds) } }
    if (search) {
      uq.$or = [{ name: { $regex: search, $options: "i" } }, { major: { $regex: search, $options: "i" } }]
    }

    const peers = await User.find(uq)
      .select("_id name surname profilePicture major interests yearOfStudy age bio")
      .limit(500)
      .lean()

    const actByUser = new Map()
    for (const a of myActs) {
      const others = (a.participants || []).filter((pid) => String(pid) !== String(meId))
      if (a.organizer && String(a.organizer) !== String(meId)) others.push(a.organizer)
      for (const uid of others) {
        const set = actByUser.get(String(uid)) || new Set()
        set.add(titleByActId.get(String(a._id)) || "Activity")
        actByUser.set(String(uid), set)
      }
    }

    const items = peers
      .map((u) =>
        mapUser(u, {
          sharedActTitles: Array.from(actByUser.get(String(u._id)) || []),
          interestMap,
        }),
      )
      .slice(0, limit)

    res.json({ items, total: items.length })
  } catch (err) {
    next(err)
  }
}

// RATING CONTROLLER FUNCTIONS
const rateUser = async (req, res) => {
  try {
    const { userId } = req.params
    const { rating, comment, activityId } = req.body
    const raterId = req.user._id

    // Validation
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" })
    }
    // Prevent users from rating themselves
    if (userId === raterId.toString()) {
      return res.status(400).json({ message: "Cannot rate yourself" })
    }

    // Find the user to be rated
    // Use the existing collection directly

    const userToRate = await User.findById(userId)
    if (!userToRate) {
      return res.status(404).json({ message: "User not found" })
    }

    // Initialize ratings array if it doesn't exist
    if (!userToRate.ratings) {
      userToRate.ratings = []
    }

    // Verify both users participated in the same activity (if activityId provided)
    if (activityId) {
      const activity = await Activity.findById(activityId)
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" })
      }
      // Ensure activity is completed before allowing rating
      const bothParticipated =
        activity.participants.includes(raterId) &&
        (activity.participants.includes(userId) || activity.createdBy.toString() === userId)

      if (!bothParticipated) {
        return res.status(403).json({
          message: "You can only rate users you have participated in activities with",
        })
      }
    }

    // Check if user has already rated this person for this activity
    // If activityId is not provided, check if they have rated them at all
    // Update existing rating or add new one
    const existingRatingIndex = userToRate.ratings.findIndex(
      (r) =>
        r.ratedBy.toString() === raterId.toString() && (activityId ? r.activityId?.toString() === activityId : true),
    )

    if (existingRatingIndex !== -1) {
      // Update existing rating
      userToRate.ratings[existingRatingIndex].rating = rating
      userToRate.ratings[existingRatingIndex].comment = comment || ""
      userToRate.ratings[existingRatingIndex].createdAt = new Date()
    } else {
      // Add new rating
      const newRating = {
        ratedBy: raterId,
        rating: Number(rating),
        comment: comment || "",
        createdAt: new Date(),
      }

      // Only add activityId if it exists
      if (activityId) {
        newRating.activityId = activityId
      }

      userToRate.ratings.push(newRating)
    }

    // Update average rating - check if method exists, otherwise calculate manually
    if (typeof userToRate.updateAverageRating === "function") {
      await userToRate.updateAverageRating()
    } else {
      // Calculate average rating manually
      const totalRatings = userToRate.ratings.length
      const sumRatings = userToRate.ratings.reduce((sum, r) => sum + r.rating, 0)
      userToRate.averageRating = totalRatings > 0 ? (sumRatings / totalRatings).toFixed(1) : 0
      userToRate.totalRatings = totalRatings
    }
    // Save the updated user
    await userToRate.save()

    // Log the action
    await new AuditLog({
      user: raterId,
      action: `Rated user ${userToRate.name} (${rating}/5 stars)`,
      meta: { ratedUserId: userId, rating, activityId },
    }).save()

    res.json({
      message: "Rating submitted successfully",
      averageRating: userToRate.averageRating,
      totalRatings: userToRate.totalRatings,
    })
  } catch (error) {
    console.error("Rating error:", error)
    res.status(500).json({ message: `Server error: ${error.message}` })
  }
}

/**
 * Get ratings for a specific user
 */
const getUserRatings = async (req, res) => {
  try {
    const { userId } = req.params
    const { page = 1, limit = 10 } = req.query
    // Find the user and populate ratings
    // Use the existing collection directly
    const user = await User.findById(userId)
      // populate the ratedBy field to get rater details
      .populate({
        path: "ratings.ratedBy",
        select: "name surname profilePicture",
      })
      // also populate activity details if available
      .populate({
        path: "ratings.activityId",
        select: "title category startDate",
      })

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    // Sort ratings by most recent first
    const sortedRatings = user.ratings
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice((page - 1) * limit, page * limit)

    res.json({
      ratings: sortedRatings,
      averageRating: user.averageRating,
      totalRatings: user.totalRatings,
      pagination: {
        currentPage: Number.parseInt(page),
        totalPages: Math.ceil(user.ratings.length / limit),
        totalItems: user.ratings.length,
      },
    })
  } catch (error) {
    console.error("Get ratings error:", error)
    res.status(500).json({ message: "Server error" })
  }
}

/**
 * Get users that can be rated by the current user
 * (users they've participated in activities with but haven't rated yet)
 */
// This function will be used to fetch ratable users
// meaning only users that the current user has participated in activities with
const getRatableUsers = async (req, res) => {
  try {
    const currentUserId = req.user._id
    // Find all activities the current user participated in
    // Only include completed activities
    const userActivities = await Activity.find({
      participants: currentUserId,
      status: "completed", // Only allow rating after activity is completed
    }).populate("participants", "name surname profilePicture averageRating totalRatings")

    // Get all unique users they've participated with
    // meaning only users that the current user has participated in activities with
    const ratableUsers = new Map()
    // Iterate through each activity
    //
    userActivities.forEach((activity) => {
      activity.participants.forEach((participant) => {
        if (participant._id.toString() !== currentUserId.toString()) {
          const userId = participant._id.toString()
          if (!ratableUsers.has(userId)) {
            ratableUsers.set(userId, {
              _id: participant._id,
              name: participant.name,
              surname: participant.surname,
              profilePicture: participant.profilePicture,
              averageRating: participant.averageRating || 0,
              totalRatings: participant.totalRatings || 0,
              sharedActivities: [],
            })
          }
          ratableUsers.get(userId).sharedActivities.push({
            _id: activity._id,
            title: activity.title,
            category: activity.category,
            startDate: activity.startDate,
          })
        }
      })
    })

    res.json({
      ratableUsers: Array.from(ratableUsers.values()),
      count: ratableUsers.size,
    })
  } catch (error) {
    console.error("Get ratable users error:", error)
    res.status(500).json({ message: "Server error" })
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  getPeopleWithActiveActivities,
  discoverUsers,
  usersFromActivities,
  rateUser,
  getUserRatings,
  getRatableUsers,
}
