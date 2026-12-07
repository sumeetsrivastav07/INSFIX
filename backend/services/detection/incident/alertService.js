import crypto from "node:crypto";

import SecurityAlert from "../../models/SecurityAlert.js";


const RULE_CATEGORIES = {
    OFF_HOURS_LOGIN: "AUTHENTICATION",
    UNUSUAL_EVENT_FREQUENCY: "BEHAVIORAL",
    BRUTE_FORCE_LOGIN: "AUTHENTICATION",
    NEW_DEVICE_LOGIN: "DEVICE",
    FAILED_ATTEMPTS_THEN_LOGIN: "AUTHENTICATION",
    UNUSUAL_LOCATION: "LOCATION",
    IMPOSSIBLE_TRAVEL: "LOCATION",
    RESTRICTED_RESOURCE_ACCESS: "DATA_EXFILTRATION",
    ABNORMAL_DATA_ACCESS_VOLUME: "DATA_EXFILTRATION",
    LARGE_OUTBOUND_TRANSFER: "DATA_EXFILTRATION",
    SUSPICIOUS_OUTBOUND_CONNECTION: "NETWORK"
};


const generateFingerprint = (userId, detection) => {

    const eventIds = [...(detection.eventIds ?? [])]
        .map(id => id.toString())
        .sort();

    const rawValue = [
        userId.toString(),
        detection.ruleId,
        ...eventIds
    ].join("|");

    return crypto
        .createHash("sha256")
        .update(rawValue)
        .digest("hex");
};


export const generateSecurityAlerts = async (
    analysisResult,
    recommendations = []
) => {

    if (!analysisResult?.userId) {
        throw new Error("Analysis result must contain a userId");
    }

    if (!Array.isArray(analysisResult.triggeredDetections)) {
        throw new Error("Triggered detections must be an array");
    }

    const userId = analysisResult.userId;

    const triggeredDetections =
        analysisResult.triggeredDetections;

    const createdAlerts = [];

    for (const detection of triggeredDetections) {

        if (!detection.ruleId || !detection.severity) {
            throw new Error("Invalid detection result");
        }

        const fingerprint = generateFingerprint(
            userId,
            detection
        );

        const alertData = {

            userId,

            ruleId: detection.ruleId,

            ruleName: detection.ruleName,

            category: RULE_CATEGORIES[detection.ruleId] ?? "BEHAVIORAL",

            severity: detection.severity,

            description: detection.description,

            evidence: detection.evidence ?? {},

            eventIds: detection.eventIds ?? [],

            recommendedActions: recommendations,

            fingerprint,

            detectedAt: detection.detectedAt ?? new Date()

        };

        try {

            const alert = await SecurityAlert.findOneAndUpdate(
                { fingerprint },
                { $setOnInsert: alertData },
                {
                    upsert: true,
                    new: true,
                    setDefaultsOnInsert: true
                }
            );

            createdAlerts.push(alert);

        } catch (error) {

            // Handle a concurrent duplicate-key insertion.
            if (error.code === 11000) {

                const existingAlert =
                    await SecurityAlert.findOne({ fingerprint });

                if (existingAlert) {
                    createdAlerts.push(existingAlert);
                    continue;
                }
            }

            throw error;
        }
    }

    return {
        userId,
        totalDetections: triggeredDetections.length,
        totalAlerts: createdAlerts.length,
        alerts: createdAlerts
    };
};