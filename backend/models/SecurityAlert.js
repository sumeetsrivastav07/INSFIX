import mongoose from "mongoose";

const securityAlertSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    incidentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Incident",
        default: null
    },

    ruleId: {
        type: String,
        required: true,
        trim: true
    },

    ruleName: {
        type: String,
        required: true,
        trim: true
    },

    category: {
        type: String,
        enum: [
            "AUTHENTICATION",
            "BEHAVIORAL",
            "DEVICE",
            "LOCATION",
            "DATA_EXFILTRATION",
            "NETWORK"
        ],
        required: true
    },

    severity: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        required: true,
        index: true
    },

    description: {
        type: String,
        required: true
    },

    evidence: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },

    eventIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "SecurityEvent"
    }],

    recommendedActions: [{
        type: String
    }],

    status: {
        type: String,
        enum: [
            "OPEN",
            "ACKNOWLEDGED",
            "RESOLVED",
            "FALSE_POSITIVE"
        ],
        default: "OPEN",
        index: true
    },

    fingerprint: {
        type: String,
        required: true,
        unique: true
    },

    detectedAt: {
        type: Date,
        default: Date.now,
        index: true
    }

}, {
    timestamps: true
});


securityAlertSchema.index({
    userId: 1,
    detectedAt: -1
});

securityAlertSchema.index({
    incidentId: 1
});


const SecurityAlert = mongoose.model(
    "SecurityAlert",
    securityAlertSchema
);

export default SecurityAlert;