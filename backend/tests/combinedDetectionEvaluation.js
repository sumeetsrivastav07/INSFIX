import { analyzeUserActivity } from "../services/detection/orchestrator.js";

import {
    extractBehavioralFeatures
} from "../services/ml/featureEngineering.js";

import {
    predictBehavioralAnomaly
} from "../services/ml/mlPredictionService.js";

import {
    combineRiskAssessment
} from "../services/ml/combinedRiskService.js";


const USER_ID = "6b142493301be8aeb0f668d6";

const userProfile = {
    userId: USER_ID,
    usualLoginHour: 9,
    usualLogoutHour: 18,
    deviceId: "DEVICE-001",
    knownDevices: ["DEVICE-001"],
    location: {
        country: "India",
        city: "Bhubaneswar",
        latitude: 20.2961,
        longitude: 85.8245
    }
};


const createEvent = (eventType, timestamp, extra = {}) => ({
    userId: USER_ID,
    eventType,
    timestamp,
    deviceId: "DEVICE-001",
    ipAddress: "192.168.1.10",
    location: {
        country: "India",
        city: "Bhubaneswar",
        latitude: 20.2961,
        longitude: 85.8245
    },
    status: "SUCCESS",
    source: "SIMULATOR",
    ...extra
});


const scenarios = {

    NORMAL: () => {
        const base = new Date();
        base.setHours(10, 0, 0, 0);

        return [
            createEvent("LOGIN", base.toISOString()),

            createEvent(
                "FILE_ACCESS",
                new Date(base.getTime() + 60000).toISOString(),
                {
                    resource: "normal-report.pdf",
                    resourceDetails: {
                        sensitivity: "INTERNAL",
                        accessMode: "READ"
                    }
                }
            ),

            createEvent(
                "LOGOUT",
                new Date(base.getTime() + 3600000).toISOString()
            )
        ];
    },


    SUSPICIOUS: () => {
        const base = new Date();
        base.setHours(2, 0, 0, 0);

        const events = [];

        // Five failed login attempts
        for (let i = 0; i < 5; i++) {
            events.push(
                createEvent(
                    "FAILED_LOGIN",
                    new Date(base.getTime() + i * 60000).toISOString(),
                    {
                        status: "FAILURE"
                    }
                )
            );
        }

        // Successful login from an unknown device
        events.push(
            createEvent(
                "LOGIN",
                new Date(base.getTime() + 6 * 60000).toISOString(),
                {
                    deviceId: "UNKNOWN-DEVICE",
                    ipAddress: "103.20.10.50"
                }
            )
        );

        // Restricted resource access
        events.push(
            createEvent(
                "FILE_DOWNLOAD",
                new Date(base.getTime() + 7 * 60000).toISOString(),
                {
                    resource: "confidential-data.pdf",
                    bytesTransferred: 500000000,
                    resourceDetails: {
                        sensitivity: "RESTRICTED",
                        accessMode: "DOWNLOAD"
                    }
                }
            )
        );

        // Large outbound network transfer
        events.push(
            createEvent(
                "NETWORK_ACTIVITY",
                new Date(base.getTime() + 8 * 60000).toISOString(),
                {
                    bytesTransferred: 500000000,
                    networkDetails: {
                        direction: "OUTBOUND",
                        connectionStatus: "SUCCESS",
                        destinationHostname: "unknown.example.com",
                        protocol: "HTTPS"
                    }
                }
            )
        );

        return events;
    }

};


const evaluateScenario = async (name, events) => {

    console.log(`\n========== ${name} SCENARIO ==========`);

    // 1. Rule-based detection
    const analysis = analyzeUserActivity(
        events,
        userProfile
    );

    // 2. Feature engineering
    const featureResult = extractBehavioralFeatures(
        events,
        userProfile
    );

    // 3. Isolation Forest prediction
    const mlResult = await predictBehavioralAnomaly(
        featureResult.features
    );

    // 4. Combined risk assessment
    const combinedRisk = combineRiskAssessment(
        analysis.riskAssessment,
        mlResult
    );

    // 5. Merge rule and ML detections
    const detections = [
        ...analysis.triggeredDetections
    ];

    if (mlResult.available && mlResult.anomaly) {
        detections.push({
            ruleId: "ML_BEHAVIORAL_ANOMALY",
            ruleName: "Isolation Forest Behavioral Anomaly",
            severity: "HIGH",
            description: "Unusual behavioral activity detected.",
            evidence: {
                anomalyScore: mlResult.anomalyScore,
                prediction: mlResult.prediction
            },
            eventIds: []
        });
    }

    console.log("Events analyzed:", events.length);

    console.log(
        "Triggered rules:",
        analysis.triggeredDetections.map(d => d.ruleId)
    );

    console.log("ML available:", mlResult.available);
    console.log("ML anomaly:", mlResult.anomaly);
    console.log("ML anomaly score:", mlResult.anomalyScore);

    console.log("Combined risk score:", combinedRisk.riskScore);
    console.log("Combined risk level:", combinedRisk.riskLevel);

    console.log(
        "Total detections including ML:",
        detections.length
    );

    return {
        scenario: name,
        events: events.length,
        ruleDetections: analysis.triggeredDetections.length,
        mlAvailable: mlResult.available,
        mlAnomaly: mlResult.anomaly,
        riskScore: combinedRisk.riskScore,
        riskLevel: combinedRisk.riskLevel,
        detections: detections.map(d => d.ruleId)
    };
};


const runEvaluation = async () => {

    console.log("\n======================================");
    console.log("INSFIX COMBINED DETECTION EVALUATION");
    console.log("======================================");

    const results = [];

    for (const [name, generator] of Object.entries(scenarios)) {

        try {
            const result = await evaluateScenario(
                name,
                generator()
            );

            results.push(result);

        } catch (error) {
            console.error(`${name} scenario failed:`, error.message);
        }
    }

    console.log("\n========== FINAL EVALUATION ==========");

    console.table(results);

    console.log("\nEvaluation completed.");
    console.log("No alerts or incidents were created.");
    console.log("======================================");
};


runEvaluation();