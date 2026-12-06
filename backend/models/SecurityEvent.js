import mongoose from "mongoose";

const securityEventSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        eventType: {
            type: String,
            required: true,
            enum: [
                "LOGIN",
                "LOGOUT",
                "FAILED_LOGIN",
                "PASSWORD_CHANGE",
                "FILE_ACCESS",
                "FILE_DOWNLOAD",
                "FILE_UPLOAD",
                "API_ACCESS",
                "NETWORK_ACTIVITY",
                "DEVICE_ACTIVITY"
            ]
        },

        category: {
            type: String,
            required: true,
            enum: [
                "AUTHENTICATION",
                "DEVICE",
                "LOCATION",
                "DATA_ACCESS",
                "NETWORK",
                "SYSTEM"
            ],
            validate: {
                validator: function (category) {
                    const categoryMap = {
                        LOGIN: "AUTHENTICATION",
                        LOGOUT: "AUTHENTICATION",
                        FAILED_LOGIN: "AUTHENTICATION",
                        PASSWORD_CHANGE: "AUTHENTICATION",
                        FILE_ACCESS: "DATA_ACCESS",
                        FILE_DOWNLOAD: "DATA_ACCESS",
                        FILE_UPLOAD: "DATA_ACCESS",
                        API_ACCESS: "NETWORK",
                        NETWORK_ACTIVITY: "NETWORK",
                        DEVICE_ACTIVITY: "DEVICE"
                    };

                    return categoryMap[this.eventType] === category;
                },
                message: "Event category does not match event type"
            }
        },
        severity: {
            type: String,
            enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
            default: "LOW",
            index: true
        },
        timestamp: {
            type: Date,
            default: Date.now,
            required: true
        },

        ipAddress: {
            type: String,
            trim: true
        },

        deviceId: {
            type: String,
            trim: true
        },

        userAgent: {
            type: String,
            trim: true
        },

        location: {
            country: String,
            region: String,
            city: String,
            latitude: Number,
            longitude: Number
        },

        action: {
            type: String,
            trim: true
        },

        resource: {
            type: String,
            trim: true
        },
        resourceDetails: {
            resourceType: {
                type: String,
                enum: [
                    "FILE",
                    "DOCUMENT",
                    "DATABASE",
                    "API_ENDPOINT",
                    "FOLDER",
                    "OTHER"
                ]
            },

            sensitivity: {
                type: String,
                enum: [
                    "PUBLIC",
                    "INTERNAL",
                    "CONFIDENTIAL",
                    "RESTRICTED"
                ],
                default: "INTERNAL"
            },

            accessMode: {
                type: String,
                enum: [
                    "READ",
                    "WRITE",
                    "DOWNLOAD",
                    "UPLOAD",
                    "DELETE"
                ]
            }
        },
        networkDetails: {
            direction: {
                type: String,
                enum: ["INBOUND", "OUTBOUND", "INTERNAL"]
            },

            destination: {
                ipAddress: {
                    type: String,
                    trim: true
                },

                hostname: {
                    type: String,
                    trim: true
                },

                port: {
                    type: Number,
                    min: 1,
                    max: 65535
                }
            },

            protocol: {
                type: String,
                enum: ["HTTP", "HTTPS", "TCP", "UDP", "DNS", "OTHER"]
            },

            connectionStatus: {
                type: String,
                enum: ["ESTABLISHED", "FAILED", "CLOSED", "BLOCKED"]
            },

            durationMs: {
                type: Number,
                min: 0
            }
        },

        bytesTransferred: {
            type: Number,
            min: 0,
            default: 0
        },

        status: {
            type: String,
            enum: ["SUCCESS", "FAILURE", "BLOCKED"],
            default: "SUCCESS"
        },

        source: {
            type: String,
            enum: ["APPLICATION", "SIMULATOR", "DATASET"],
            default: "APPLICATION"
        },

        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }

    },
    {
        timestamps: true
    }
);

// Compound indexes for efficient event queries
securityEventSchema.index({
    userId: 1,
    timestamp: -1
});

securityEventSchema.index({
    eventType: 1,
    timestamp: -1
});

securityEventSchema.index({
    status: 1,
    timestamp: -1
});

const SecurityEvent = mongoose.model(
    "SecurityEvent",
    securityEventSchema
);

export default SecurityEvent;