import mongoose from "mongoose";

const timelineSchema = new mongoose.Schema({

    actionType: {
        type: String,
        enum: [
            "INCIDENT_CREATED",
            "ALERT_LINKED",
            "STATUS_CHANGED",
            "INVESTIGATION_STARTED",
            "NOTE_ADDED",
            "ACTION_RECOMMENDED",
            "RESPONSE_SIMULATED",
            "INCIDENT_RESOLVED",
            "FALSE_POSITIVE_MARKED"
        ],
        required: true
    },

    description: {
        type: String,
        required: true
    },

    performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },

    timestamp: {
        type: Date,
        default: Date.now
    }

}, {
    _id: true
});


const incidentSchema = new mongoose.Schema({

    incidentNumber: {
        type: String,
        unique: true,
        required: true
    },

    title: {
        type: String,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    alertIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "SecurityAlert"
    }],

    eventIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "SecurityEvent"
    }],

    threatCategories: [{
        type: String
    }],

    severity: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        required: true,
        index: true
    },

    riskScore: {
        type: Number,
        min: 0,
        max: 100,
        required: true
    },

    riskLevel: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        required: true
    },

    status: {
        type: String,
        enum: [
            "OPEN",
            "INVESTIGATING",
            "CONTAINMENT_SIMULATED",
            "RESOLVED",
            "FALSE_POSITIVE"
        ],
        default: "OPEN",
        index: true
    },

    recommendedActions: [{
        type: String
    }],

    responseStatus: {
        type: String,
        enum: [
            "NOT_STARTED",
            "SIMULATED",
            "COMPLETED"
        ],
        default: "NOT_STARTED"
    },

    timeline: {
        type: [timelineSchema],
        default: []
    },

    firstDetectedAt: {
        type: Date,
        default: Date.now
    },

    lastUpdatedAt: {
        type: Date,
        default: Date.now
    },

    resolvedAt: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
});


incidentSchema.index({
    userId: 1,
    status: 1,
    firstDetectedAt: -1
});

incidentSchema.index({
    severity: 1,
    status: 1
});


const Incident = mongoose.model(
    "Incident",
    incidentSchema
);

export default Incident;