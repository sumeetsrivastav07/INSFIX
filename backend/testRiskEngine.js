import { assessRisk } from "./services/detection/riskEngine.js";


const mockDetections = [
    {
        ruleId: "BRUTE_FORCE_LOGIN",
        ruleName: "Brute Force Login Detection",
        triggered: true,
        severity: "CRITICAL",
        userId: "USER_001",
        eventIds: ["EVENT_001", "EVENT_002"],
        description: "Multiple failed login attempts detected.",
        evidence: {
            failedAttempts: 8
        }
    },

    {
        ruleId: "NEW_DEVICE_LOGIN",
        ruleName: "New Device Login Detection",
        triggered: true,
        severity: "MEDIUM",
        userId: "USER_001",
        eventIds: ["EVENT_003"],
        description: "Unrecognized device detected.",
        evidence: {
            currentDevice: "DEVICE_UNKNOWN"
        }
    },

    {
        ruleId: "OFF_HOURS_LOGIN",
        ruleName: "Off-Hours Login Detection",
        triggered: true,
        severity: "HIGH",
        userId: "USER_001",
        eventIds: ["EVENT_004"],
        description: "Login outside working hours.",
        evidence: {
            loginHour: 2
        }
    }
];


console.log("\n========== INSFIX RISK ENGINE TEST ==========\n");


// Test 1: Multiple suspicious detections
const result = assessRisk(mockDetections);

console.log("TEST 1: Multiple Detection Signals");
console.log(JSON.stringify(result, null, 2));


// Test 2: No suspicious detections
const normalResult = assessRisk([
    {
        ruleId: "OFF_HOURS_LOGIN",
        triggered: false,
        severity: "LOW",
        eventIds: []
    }
]);

console.log("\nTEST 2: Normal Activity");
console.log("Risk Score:", normalResult.riskScore);
console.log("Risk Level:", normalResult.riskLevel);


// Test 3: Invalid input
try {
    assessRisk("invalid");

} catch (error) {
    console.log("\nTEST 3: Invalid Input");
    console.log(error.message);
}


// Test 4: Multiple users
try {
    assessRisk([
        {
            ...mockDetections[0],
            userId: "USER_001"
        },
        {
            ...mockDetections[1],
            userId: "USER_002"
        }
    ]);

} catch (error) {
    console.log("\nTEST 4: Multiple User Validation");
    console.log(error.message);
}


// TEST 5: Duplicate rule aggregation

const duplicateResult = assessRisk([
    {
        ruleId: "OFF_HOURS_LOGIN",
        triggered: true,
        severity: "HIGH",
        userId: "USER_001",
        eventIds: ["EVENT_001"]
    },
    {
        ruleId: "OFF_HOURS_LOGIN",
        triggered: true,
        severity: "HIGH",
        userId: "USER_001",
        eventIds: ["EVENT_002"]
    },
    {
        ruleId: "OFF_HOURS_LOGIN",
        triggered: true,
        severity: "HIGH",
        userId: "USER_001",
        eventIds: ["EVENT_003"]
    }
]);

console.log("\nTEST 5: Duplicate Rule Aggregation");

console.log(
    "Unique Rules:",
    duplicateResult.totalTriggeredRules
);

console.log(
    "Detection Occurrences:",
    duplicateResult.totalDetectionOccurrences
);

console.log(
    "Associated Events:",
    duplicateResult.eventIds.length
);


// TEST 6: Explainability

console.log("\nTEST 6: Explainable Risk Assessment");

console.log(
    "Explanations:",
    duplicateResult.explanations.length
);

console.log(
    "Recommendations:",
    duplicateResult.recommendations
);


console.log("\n========== TESTS COMPLETED ==========\n");