// activity.js
const mongoose = require('mongoose');
const { create } = require('./audit-log');
//const { updateActivity } = require('../controllers/activity-controller');

/* Edward Clements: The Activity schema defines the structure for storing event-related data in the database. 
   Each activity represents an event created by a user and contains details such as the title, description, 
   category, location, schedule (start and end dates/times), maximum and current participants, status, and tags. 
   The schema also keeps track of who created the activity, when it was created, and when it was last updated. 
   Participants are stored as references to User documents, allowing easy population of user details. 
   The schema ensures data integrity through validations such as maximum character lengths, enumerated values 
   for category and status, and pre-save hooks that update timestamps and prevent exceeding the maximum number of participants. */

const activitySchema = new mongoose.Schema({
    title : { type: String, required: true , trim : true , maxlength: 100, },
    description : {
        type: String, required: true , trim : true , maxlength: 1000
    },
    category: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    enum: [
      "sports",
      "study groups",
      "social events",
      "gaming",
      "fitness",
      "food & dining",
      "academic",
      "cultural",
      "other"
    ],
    default: "other"
  },
    location : { type: String, required: true , trim : true , maxlength: 200},
    startDate: { type: Date, required: true }, // just the date (e.g. 2025-09-16)
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ }, // "HH:mm" 24hr format
    endDate: { type: Date, required: false },
    endTime: { type: String, required: false,},
    maxParticipants : { type: Number, required: true , min: 1 , max: 1000},
    currentParticipants : { type: Number, default: 1 , min: 1},
    status : { type: String, required: true ,
        enum:["active", "cancelled", "completed"],
        default: "active"
    },
    tags : [{ type: String, trim : true , maxlength: 50 }],
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', default: []  }],
    createdOn : { type: Date, default: Date.now },
    updateOn: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // For admin roles
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    deleteReason: { type: String, default: null },
    },
  {
    collection: 'trx_Activities',
    timestamps: true
  }
)

activitySchema.index({ category: 1, deletedAt: 1, status: 1 });
activitySchema.pre('save', function(next) {
    this.updateOn = Date.now();
    next();
});

// make sure we dont exceed maxParticipants
activitySchema.pre('save', function(next) {
    if (this.currentParticipants > this.maxParticipants) {
        return next(new Error('Current participants cannot exceed maximum participants'));
    }
    next();
});


const joinRequestSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message:   { type: String, trim: true, maxlength: 300 },
  status:    { type: String, enum: ['pending','accepted','rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });


activitySchema.add({
     joinRequests: { type: [joinRequestSchema], default: [] },
});


module.exports = mongoose.model('Activity', activitySchema);