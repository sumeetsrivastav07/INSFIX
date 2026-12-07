import { analyzeUserActivity } from "./services/detection/orchestrator.js";


const userProfile = {
    _id: "USER_001",

    usualLoginHour: 9,
    usualLogoutHour: 18,

    deviceId: "DEVICE_001",

    knownDevices: ["DEVICE_001"],

    location: {
        country: "India",
        city: "Bhubaneswar",
        latitude: 20.2961,
        longitude: 85.8245
    }
};


const events = [
    // Failed login attempts
    ...Array.from({ length: 6 }, (_, index) => ({
        _id: `FAILED_${index + 1}`,
        userId: "USER_001",
        eventType: "FAILED_LOGIN",
        timestamp: new Date(
            Date.UTC(2026, 11, 7, 2, 0, index)
        )
    })),

    // Successful login from an unknown device
    {
        _id: "LOGIN_001",
        userId: "USER_001",
        eventType: "LOGIN",
        timestamp: new Date(
            Date.UTC(2026, 11, 7, 2, 10)
        ),
        deviceId: "UNKNOWN_DEVICE",

        location: {
            country: "Germany",
            city: "Berlin",
            latitude: 52.52,
            longitude: 13.405
        }
    },

    // Restricted resource access
    {
        _id: "FILE_001",
        userId: "USER_001",
        eventType: "FILE_ACCESS",
        timestamp: new Date(
            Date.UTC(2026, 11, 7, 2, 15)
        ),
        resource: "confidential_data.pdf",

        resourceDetails: {
            resourceType: "FILE",
            sensitivity: "RESTRICTED",
            accessMode: "READ"
        }
    },

    // Large outbound transfer
    {
        _id: "NETWORK_001",
        userId: "USER_001",
        eventType: "NETWORK_ACTIVITY",
        timestamp: new Date(
            Date.UTC(2026, 11, 7, 2, 20)
        ),

        bytesTransferred: 500 * 1024 * 1024,

        networkDetails: {
            direction: "OUTBOUND",
            protocol: "HTTPS",
            connectionStatus: "ESTABLISHED",
            destinationHostname: "example.com"
        }
    }
];


console.log("\n========== INSFIX ORCHESTRATOR TEST ==========\n");

const result = analyzeUserActivity(
    events,
    userProfile
);

console.log(
    JSON.stringify(result, null, 2)
);

console.log("\n========== TEST SUMMARY ==========\n");

console.log(
    "Events Analyzed:",
    result.totalEventsAnalyzed
);

console.log(
    "Rules Executed:",
    result.totalRulesExecuted
);

console.log(
    "Triggered Rules:",
    result.triggeredDetections.length
);

console.log(
    "Risk Score:",
    result.riskAssessment.riskScore
);

console.log(
    "Risk Level:",
    result.riskAssessment.riskLevel
);

console.log("\n========== TEST COMPLETED ==========\n");