const Activity = require('../models/activity');
const AuditLog = require('../models/audit-log'); // optional
const {createNotification} = require('../services/notification-service');
/* Edward Clements: This endpoint handles the creation of a new activity. 
   It takes user-provided details such as title, description, category, 
   location, scheduling info, max participants, and tags. The activity 
   is then saved to the database with the requesting user recorded as 
   both the creator and an initial participant. To support accountability, 
   an optional audit log entry is created for each new activity. 
   On success, the saved activity document is returned in the response. */
const createActivity = async (req, res) => {
  try {
    const { 
      title, description, category, location, startDate, startTime,
      endDate, endTime, maxParticipants, tags, userId, participants
    } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    const activity = new Activity({
      title,
      description,
      category,
      location,
      startDate,
      startTime,
      endDate,
      endTime,
      maxParticipants,
      tags,
      createdBy: userId,
      participants: [userId],
    });

    const savedActivity = await activity.save();

    // Optional: create an audit log
     await AuditLog.create({ action: 'create', model: 'Activity', modelId: savedActivity._id, performedBy: userId });

    res.status(201).json(savedActivity);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// get all activities with filtering, pagination, and sorting if needed
const getActivities = async (req, res) => {
  try {
    const { category, status, createdBy, page = 1, limit = 10 } = req.query
    
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of today

    const filter = { 
      $and: [
        // 1. Base filter for non-deleted items
        { $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }] },
        
        // 2. Time-based filter
        {
          $or: [
            // 2a. If endDate is defined and is today or in the future
            { endDate: { $gte: today } },
            // 2b. If endDate is NOT defined (or null) AND startDate is today or in the future
            { 
              $and: [
                { $or: [ { endDate: { $exists: false } }, { endDate: null } ] },
                { startDate: { $gte: today } }
              ]
            }
          ]
        }
      ]
    }
    
    // Apply other filters
    if (category) filter.category = category
    if (status) filter.status = status
    if (createdBy) filter.createdBy = createdBy
    // Pagination
    const skip = (page - 1) * limit
    // Fetch activities with related data
    const activities = await Activity.find(filter)
      .populate("createdBy", "name surname email profilePicture yearOfStudy major")
      .populate("participants", "name surname")
      //.populate("category", "name description icon color")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number.parseInt(limit))
    // Total count for pagination
    const total = await Activity.countDocuments(filter)
    // Log the action
    res.json({
      activities,
      pagination: {
        currentPage: Number.parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: Number.parseInt(limit),
      },
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
} 


const updateActivity = async (req, res) => {
    try {
        const activity = await Activity.findById(req.params.id)
        if (!activity) return res.status(404).json({ message: 'Activity not found' })
        // Only orgaizer can update the activity 
        if (activity.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Forbidden' })
        }
        // Update activity fields
        const updatableFields = [
            'title', 'description', 'category', 'date', 'location', 'status', 'maxParticipants'
        ]
        let hasChanges = false
        updatableFields.forEach(field => {
            if (req.body[field] !== undefined && req.body[field] !== activity[field]) {
                activity[field] = req.body[field]
                hasChanges = true
            }
        })
        if (hasChanges) {
            await activity.save()
            await new AuditLog({
                user: req.user._id, 
                action: `Updated activity: ${activity.title}`,
                meta : { activityId: activity._id },
            }).save()
                const participantsToNotify = activity.participants.filter(
                 (p) => p.toString() !== req.user._id.toString()
                );

                for (const participantId of participantsToNotify) {
                await createNotification({
                  user: participantId,
                  fromUser: req.user._id,
                  activity: activity._id,
                  type: 'activity_updated',
                  title: 'Activity Updated',
                  body: `The activity "${activity.title}" has been updated. Check the latest details.`,
                });
              }
            }
        await activity.populate("createdBy", "name surname email")

        res.json(activity)
    } catch (err) {
        res.status(500).json({ message: err.message })
    }

}


// delete an activity
const deleteActivity = async (req, res) => {
    try {
        const activity = await Activity.findById(req.params.id)

        if (!activity) return res.status(404).json({ message: 'Activity not found' })
        // Only orgaizer can delete the activity
        if (activity.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Forbidden' })
        }

        activity.deletedAt = new Date()
        activity.deletedBy = req.user._id
        activity.deleteReason = activity.deleteReason || 'Organizer delete'
        await activity.save()

        // log the action in audit log
        await new AuditLog({
            user: req.user._id,
            action: `Deleted activity: ${activity.title}`,
            meta : { activityId: activity._id },
        }).save()
        res.json({ message: 'Activity deleted' })
    } catch (err) {
        res.status(500).json({ message: err.message })

    }
}




// Join activity (add user to participants)
const joinActivity = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id)

    if (!activity) {
      return res.status(404).json({ message: "Activity not found" })
    }
    if (activity.deletedAt) return res.status(400).json({ message: "Activity has been removed" })

    // Check if activity is active
    if (activity.status !== "active") {
      return res.status(400).json({ message: "Cannot join inactive activity" })
    }

    // Check if user is already a participant
    if (activity.participants.includes(req.user._id)) {
      return res.status(400).json({ message: "Already joined this activity" })
    }

    // Check if activity is full
    if (activity.maxParticipants && activity.currentParticipants >= activity.maxParticipants) {
      return res.status(400).json({ message: "Activity is full" })
    }

    // Add user to participants
    activity.participants.push(req.user._id)
    activity.currentParticipants += 1
    await activity.save()

    // Log the join
    await new AuditLog({
      user: req.user._id,
      action: `Joined activity: ${activity.title}`,
      meta: { activityId: activity._id },
    }).save()

    res.json({ message: "Successfully joined activity" })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// Leave activity (remove user from participants)
const leaveActivity = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id)

    if (!activity) {
      return res.status(404).json({ message: "Activity not found" })
    }
    if (activity.deletedAt) return res.status(400).json({ message: "Activity has been removed" })

    // Check if user is a participant
    if (!activity.participants.includes(req.user._id)) {
      return res.status(400).json({ message: "Not a participant in this activity" })
    }

    // Remove user from participants
    activity.participants = activity.participants.filter(
      (participant) => participant.toString() !== req.user._id.toString(),
    )
    activity.currentParticipants -= 1
    await activity.save()

    // Log the leave
    await new AuditLog({
      user: req.user._id,
      action: `Left activity: ${activity.title}`,
      meta: { activityId: activity._id },
    }).save()

    res.json({ message: "Successfully left activity" })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

//Retrieve all activities that a user is involved in.
//Involved means -- they are the creator,organiser, or listed as a participant.
//this has been tested with Swagger and it is correct
const getUserActivities = async (req,res) =>{
  try{

    //retrieve user
    const userId = req.params.userId || req.user?._id;
    if(!userId) return res.status(400).json({message: "Missing userID"});

    const { status, page = 1, limit = 10} = req.query;

    //Mongo filter
    const filter = {
      $and: [
        { $or: [{ createdBy: userId }, { participants: userId }] },
        { $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }] }
      ]
    }

    //calculate pagination values
    const skip = (Number(page)-1)* Number(limit);

    //find activities matching the filter
    //count how many total docs match

    const[activities, total] = await Promise.all([
      Activity.find(filter)
      //Populate the creator field (createdBy) with selected User info
      .populate("createdBy", "name surname email profilePicture yearOfStudy major")
      .populate("participants", "name surname email profilePicture yearOfStudy major")
      //sort by startDate and startTime ascending
      .sort({startDate:1, startTime:1})
      .skip(skip)
      .limit(Number(limit)),
      Activity.countDocuments(filter),
    ]);
    
    //send the response
    res.json({
      activities,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total/Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit),
      },
    });
  } catch(err){
    res.status(500).json({message: err.message});
  }
};
// Send a join request
const sendJoinRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id; // From auth middleware

    const activity = await Activity.findById(id);
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }

    // Check if activity is active
    if (activity.status !== 'active') {
      return res.status(400).json({ message: "Cannot join inactive activity" });
    }

    // Check if user is the organizer
    if (activity.createdBy.toString() === userId.toString()) {
      return res.status(400).json({ message: "Cannot send join request to your own activity" });
    }

    // Check if user is already a participant
    if (activity.participants.includes(userId)) {
      return res.status(400).json({ message: "Already a participant in this activity" });
    }

    // Check if user already has a pending request
    if (activity.joinRequests && activity.joinRequests.includes(userId)) {
      return res.status(400).json({ message: "Join request already sent" });
    }

    // Check if activity is full
    if (activity.currentParticipants >= activity.maxParticipants) {
      return res.status(400).json({ message: "Activity is full" });
    }

    // Add user to joinRequests array
    if (!activity.joinRequests) {
      activity.joinRequests = [];
    }
    activity.joinRequests.push(userId);
    await activity.save();

    // Log the action
    await AuditLog.create({
      user: userId,
      action: `Sent join request for activity: ${activity.title}`,
      meta: { activityId: activity._id }
    });

    res.status(200).json({ 
      message: "Join request sent successfully",
      activity: {
        _id: activity._id,
        joinRequests: activity.joinRequests
      }
    });
  } catch (error) {
    console.error('Send join request error:', error);
    res.status(500).json({ message: "Server error" });
  }
};

// Cancel a pending request
const cancelJoinRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const activity = await Activity.findById(id);
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }

    // Check if user has a pending request
    if (!activity.joinRequests || !activity.joinRequests.includes(userId)) {
      return res.status(400).json({ message: "No pending join request found" });
    }

    // Remove user from joinRequests array
    activity.joinRequests = activity.joinRequests.filter(
      requestUserId => requestUserId.toString() !== userId.toString()
    );
    await activity.save();

    // Log the action
    await AuditLog.create({
      user: userId,
      action: `Cancelled join request for activity: ${activity.title}`,
      meta: { activityId: activity._id }
    });

    res.status(200).json({ 
      message: "Join request cancelled successfully",
      activity: {
        _id: activity._id,
        joinRequests: activity.joinRequests
      }
    });
  } catch (error) {
    console.error('Cancel join request error:', error);
    res.status(500).json({ message: "Server error" });
  }
};
// ACcept a join request
const acceptJoinRequest = async (req, res) => {
  try {
    const { id } = req.params
    const { userId } = req.body
    const organizerId = req.user._id

    console.log('=== Accept join request called ===')
    console.log('Activity ID:', id)
    console.log('User ID to accept:', userId)
    console.log('Organizer ID:', organizerId.toString())

    const activity = await Activity.findById(id)
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" })
    }

    console.log('Activity found:', activity.title)
    console.log('joinRequests array:', JSON.stringify(activity.joinRequests))

    // Check if user is the organizer
    if (activity.createdBy.toString() !== organizerId.toString()) {
      return res.status(403).json({ message: "Only the organizer can accept join requests" })
    }

    if (!activity.joinRequests || !Array.isArray(activity.joinRequests)) {
      return res.status(400).json({ message: "No join requests found" })
    }

    // Handle BOTH formats: simple userId OR object with .user property
    const requestIndex = activity.joinRequests.findIndex((req) => {
      // If it's an object with .user property
      if (typeof req === 'object' && req.user) {
        return req.user.toString() === userId.toString()
      }
      // If it's just a userId
      return req.toString() === userId.toString()
    })

    if (requestIndex === -1) {
      console.log('User not found in join requests')
      console.log('Looking for:', userId)
      console.log('Available requests:', activity.joinRequests.map(r => 
        typeof r === 'object' && r.user ? r.user.toString() : r.toString()
      ))
      return res.status(400).json({ message: "No pending join request from this user" })
    }

    // Check if activity is full
    if (activity.currentParticipants >= activity.maxParticipants) {
      return res.status(400).json({ message: "Activity is full" })
    }

    // Remove from joinRequests array
    activity.joinRequests.splice(requestIndex, 1)

    // Add to participants if not already there
    if (!activity.participants.includes(userId)) {
      activity.participants.push(userId)
      activity.currentParticipants = (activity.currentParticipants || 0) + 1
    }

    await activity.save()

    // Log the action
    await AuditLog.create({
      user: organizerId,
      action: `Accepted join request for activity: ${activity.title}`,
      meta: { activityId: activity._id, acceptedUserId: userId },
    })

    res.status(200).json({
      message: "Join request accepted successfully",
      activity: {
        _id: activity._id,
        participants: activity.participants,
        joinRequests: activity.joinRequests,
        currentParticipants: activity.currentParticipants,
      },
    })
  } catch (error) {
    console.error("Accept join request error:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
}

// Fixed Reject a join request - matches the simple array structure
const rejectJoinRequest = async (req, res) => {
  try {
    const { id } = req.params
    const { userId } = req.body
    const organizerId = req.user._id

    console.log('=== Reject join request called ===')
    console.log('Activity ID:', id)
    console.log('User ID to reject:', userId)
    console.log('Organizer ID:', organizerId.toString())

    const activity = await Activity.findById(id)
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" })
    }

    console.log('Activity found:', activity.title)
    console.log('joinRequests array:', JSON.stringify(activity.joinRequests))

    // Check if user is the organizer
    if (activity.createdBy.toString() !== organizerId.toString()) {
      return res.status(403).json({ message: "Only the organizer can reject join requests" })
    }

    if (!activity.joinRequests || !Array.isArray(activity.joinRequests)) {
      return res.status(400).json({ message: "No join requests found" })
    }

    // Handle BOTH formats: simple userId OR object with .user property
    const requestIndex = activity.joinRequests.findIndex((req) => {
      if (typeof req === 'object' && req.user) {
        return req.user.toString() === userId.toString()
      }
      return req.toString() === userId.toString()
    })

    if (requestIndex === -1) {
      console.log('User not found in join requests')
      console.log('Looking for:', userId)
      console.log('Available requests:', activity.joinRequests.map(r =>
        typeof r === 'object' && r.user ? r.user.toString() : r.toString()
      ))
      return res.status(400).json({ message: "No pending join request from this user" })
    }

    // Remove from joinRequests array
    activity.joinRequests.splice(requestIndex, 1)

    await activity.save()

    // Log the action
    await AuditLog.create({
      user: organizerId,
      action: `Rejected join request for activity: ${activity.title}`,
      meta: { activityId: activity._id, rejectedUserId: userId },
    })

    res.status(200).json({
      message: "Join request rejected successfully",
      activity: {
        _id: activity._id,
        joinRequests: activity.joinRequests,
      },
    })
  } catch (error) {
    console.error("Reject join request error:", error)
    res.status(500).json({ message: "Server error", error: error.message })
  }
}

/**
 * Get all join requests for an activity with user details (organizer only)
 */
const getJoinRequests = async (req, res) => {
  try {
    const { id } = req.params
    const organizerId = req.user._id

    const activity = await Activity.findById(id).populate(
      "joinRequests.user",
      "name surname email profilePicture yearOfStudy major",
    )
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" })
    }

    // Check if user is the organizer
    if (activity.createdBy.toString() !== organizerId.toString()) {
      return res.status(403).json({ message: "Only the organizer can view join requests" })
    }

    const joinRequestsWithDetails = activity.joinRequests
      ? activity.joinRequests
          .filter(req => req.status === 'pending')
          .map(req => ({
          _id: req._id,
          userId: req.user._id,
          name: req.user.name,
          surname: req.user.surname,
          email: req.user.email,
          avatar: req.user.profilePicture,
          year: req.user.yearOfStudy,
          major: req.user.major,
          requestedAt: req.createdAt,
        }))
      : []

    res.status(200).json({
      message: "Join requests retrieved successfully",
      joinRequests: joinRequestsWithDetails,
      count: joinRequestsWithDetails.length,
    })
  } catch (error) {
    console.error("Get join requests error:", error)
    res.status(500).json({ message: "Server error" })
  }
}

  // User submits a join request (creates a pending request)
const requestToJoin = async (req, res) => {
  try {
    const { activityId } = req.params;
    const { message } = req.body || {};
    const userId = req.user._id;

    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ message: 'Activity not found' });

    if (activity.createdBy.toString() === userId.toString()) {
      return res.status(400).json({ message: 'Organizer cannot request to join own activity' });
    }
    if (activity.participants.some(p => p.toString() === userId.toString())) {
      return res.status(400).json({ message: 'You already joined this activity' });
    }
    if (activity.joinRequests.some(r => r.user.toString() === userId.toString() && r.status === 'pending')) {
      return res.status(400).json({ message: 'You already requested to join' });
    }

    activity.joinRequests.push({ user: userId, message });
    await activity.save();
    // ✅ Create a notification for the organizer
    await createNotification({
      user: activity.createdBy,          // recipient = organizer
      fromUser: req.user._id,            // who triggered it (the requester)
      activity: activity._id,            // link to this activity
      type: 'join_request',
      title: 'New Join Request',
      body: `${req.user.name || 'A user'} requested to join your activity "${activity.title}".`,
    });

    return res.status(201).json({ message: 'Request submitted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//TODO: Confirm with Cas and Kerry whether this is needed / duplicate
// // Organizer lists pending requests for their activity
// const getJoinRequests = async (req, res) => {
//   try {
//     const { activityId } = req.params;
//     const activity = await Activity.findById(activityId)
//       .populate('createdBy', '_id')
//       .populate('joinRequests.user', 'name surname profilePicture');

//      const ownerId = (activity.createdBy && activity.createdBy._id)
//      ? activity.createdBy._id.toString()
//      : activity.createdBy.toString(); // when not populated
//     if (ownerId !== req.user._id.toString()) {
//       return res.status(403).json({ message: 'Forbidden' });
//     }

//     const requests = activity.joinRequests.filter(r => r.status === 'pending');
//     res.json({ requests });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// };

// Organizer accepts/rejects a specific request
const decideJoinRequest = async (req, res) => {
  try {
    const { activityId, requestId } = req.params;
    const { action } = req.body; // 'accept' | 'reject'

    const activity = await Activity.findById(activityId).populate('createdBy', '_id');
    if (!activity) return res.status(404).json({ message: 'Activity not found' });
    const ownerId = (activity.createdBy && activity.createdBy._id)? activity.createdBy._id.toString(): activity.createdBy.toString();
   if (ownerId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const r = activity.joinRequests.id(requestId);
    if (!r) return res.status(404).json({ message: 'Request not found' });
    if (r.status !== 'pending') return res.status(400).json({ message: 'Request already decided' });

    if (action === 'accept') {
      const isAlreadyParticipant = activity.participants.some(p => p.toString() === r.user.toString());
      if (!isAlreadyParticipant) {
        // capacity guard
        if (activity.maxParticipants && activity.currentParticipants >= activity.maxParticipants) {
          return res.status(400).json({ message: 'Activity is full' });
        }
        activity.participants.push(r.user);
        activity.currentParticipants += 1; // if you keep this counter manually
      }
      r.status = 'accepted';
      await createNotification({
        user: r.user,                // requester (the person who asked to join)
        fromUser: req.user._id,      // organizer
        activity: activity._id,
        type: 'join_request_accepted',
        title: 'Join Request Accepted',
        body: `Your join request for "${activity.title}" has been accepted.`,
      });
    } else if (action === 'reject') {
      r.status = 'rejected';
      await createNotification({
        user: r.user,                // requester (the person who asked to join)
        fromUser: req.user._id,      // organizer
        activity: activity._id,
        type: 'join_request_rejected',
        title: 'Join Request Rejected',
        body: `Your join request for "${activity.title}" has been rejected.`,
      });
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    await activity.save();
    res.json({ message: `Request ${action}ed` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


const getActivityById = async (req, res) => {
  try {
    const { id } = req.params

    const activity = await Activity.findById(id)
      .populate("createdBy", "name surname email profilePicture yearOfStudy major averageRating totalRatings")
      .populate("participants", "name surname email profilePicture yearOfStudy major averageRating totalRatings")

    if (!activity) {
      return res.status(404).json({ message: "Activity not found" })
    }

    // Check if activity is deleted
    if (activity.deletedAt) {
      return res.status(404).json({ message: "Activity not found" })
    }

    // Format the response to match the frontend expectations
    const response = {
      _id: activity._id,
      title: activity.title,
      description: activity.description,
      category: activity.category,
      location: activity.location,
      startDate: activity.startDate,
      startTime: activity.startTime,
      endDate: activity.endDate,
      endTime: activity.endTime,
      maxParticipants: activity.maxParticipants,
      currentParticipants: activity.currentParticipants,
      status: activity.status,
      tags: activity.tags,
      organizer: activity.createdBy,
      participants: activity.participants,
    }

    res.json(response)
  } catch (err) {
    console.error("Get activity by ID error:", err)
    res.status(500).json({ message: err.message })
  }
};

module.exports = {
  createActivity,
  getActivities,
  getActivityById, 
  updateActivity,
  deleteActivity,
  joinActivity,
  leaveActivity,
  getUserActivities,
  sendJoinRequest,
  cancelJoinRequest,
  acceptJoinRequest,
  rejectJoinRequest,
  getJoinRequests,
  requestToJoin,
  decideJoinRequest,
};
