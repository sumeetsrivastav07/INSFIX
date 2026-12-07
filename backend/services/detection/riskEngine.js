const RISK_LEVELS = {
    LOW: { min: 0, max: 29 },
    MEDIUM: { min: 30, max: 59 },
    HIGH: { min: 60, max: 79 },
    CRITICAL: { min: 80, max: 100 }
};


// Base score depends on the severity of the strongest signal.
const SEVERITY_SCORES = {
    LOW: 20,
    MEDIUM: 45,
    HIGH: 65,
    CRITICAL: 85
};


// Map detection rules to their threat categories.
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


const ACTION_RECOMMENDATIONS = {
    BRUTE_FORCE_LOGIN: [
        "Temporarily restrict repeated authentication attempts.",
        "Review authentication logs for the affected account."
    ],

    NEW_DEVICE_LOGIN: [
        "Verify the new device with the account owner.",
        "Review recent account activity."
    ],

    FAILED_ATTEMPTS_THEN_LOGIN: [
        "Verify the successful login with the account owner.",
        "Review the account for unauthorized access."
    ],

    OFF_HOURS_LOGIN: [
        "Verify whether the login was expected.",
        "Review the session and associated activity."
    ],

    UNUSUAL_LOCATION: [
        "Verify the user's login location.",
        "Review recent authentication activity."
    ],

    IMPOSSIBLE_TRAVEL: [
        "Investigate both login sessions.",
        "Verify whether a VPN or proxy explains the location change."
    ],

    RESTRICTED_RESOURCE_ACCESS: [
        "Review the user's authorization for the resource.",
        "Audit related data access activity."
    ],

    ABNORMAL_DATA_ACCESS_VOLUME: [
        "Investigate the unusually high access volume.",
        "Review the accessed files and resources."
    ],

    LARGE_OUTBOUND_TRANSFER: [
        "Investigate the destination and transferred data.",
        "Verify whether the transfer was authorized."
    ],

    SUSPICIOUS_OUTBOUND_CONNECTION: [
        "Investigate the outbound destination.",
        "Review associated network activity."
    ],

    UNUSUAL_EVENT_FREQUENCY: [
        "Investigate the unusually high event frequency.",
        "Review related user activity."
    ]
};


const getRiskLevel = score => {
    for (const [level, range] of Object.entries(RISK_LEVELS)) {
        if (score >= range.min && score <= range.max) {
            return level;
        }
    }

    return "CRITICAL";
};


const getThreatCategories = detections => {
    return [
        ...new Set(
            detections
                .map(detection =>
                    RULE_CATEGORIES[detection.ruleId]
                )
                .filter(Boolean)
        )
    ];
};


const getRecommendations = detections => {
    const recommendations = detections.flatMap(
        detection =>
            ACTION_RECOMMENDATIONS[detection.ruleId] ?? [
                "Investigate the suspicious activity."
            ]
    );

    return [...new Set(recommendations)];
};


const calculateRiskScore = detections => {

    if (detections.length === 0) {
        return {
            score: 0,
            breakdown: {
                strongestSignal: 0,
                additionalRuleSignals: 0,
                categoryDiversityBonus: 0
            }
        };
    }

    const severityValues = detections.map(
        detection =>
            SEVERITY_SCORES[detection.severity] ?? 0
    );

    const strongestSignal = Math.max(...severityValues);

    const additionalRuleSignals =
        Math.max(0, detections.length - 1) * 10;

    const categories = getThreatCategories(detections);

    const categoryDiversityBonus =
        Math.max(0, categories.length - 1) * 10;

    const score = Math.min(
        100,
        strongestSignal +
        additionalRuleSignals +
        categoryDiversityBonus
    );

    return {
        score,
        breakdown: {
            strongestSignal,
            additionalRuleSignals,
            categoryDiversityBonus
        }
    };
};


export const assessRisk = (
    detections,
    options = {}
) => {

    if (!Array.isArray(detections)) {
        throw new Error("Detection results must be an array");
    }

    const triggeredDetections = detections.filter(
        detection => detection?.triggered === true
    );

    const invalidDetection = triggeredDetections.find(
        detection =>
            !detection.ruleId ||
            !SEVERITY_SCORES[detection.severity]
    );

    if (invalidDetection) {
        throw new Error(
            "Invalid detection result: missing ruleId or valid severity"
        );
    }

    const userIds = [
        ...new Set(
            triggeredDetections
                .map(detection => detection.userId)
                .filter(Boolean)
        )
    ];

    if (userIds.length > 1) {
        throw new Error(
            "Risk assessment cannot combine detections from multiple users"
        );
    }

    const {
        score,
        breakdown
    } = calculateRiskScore(triggeredDetections);

    const riskLevel = getRiskLevel(score);

    const threatCategories =
        getThreatCategories(triggeredDetections);

    const recommendations =
        getRecommendations(triggeredDetections);

    const explanations = triggeredDetections.map(
        detection => ({
            ruleId: detection.ruleId,
            ruleName: detection.ruleName,
            severity: detection.severity,
            description: detection.description,
            evidence: detection.evidence
        })
    );

    const eventIds = [
        ...new Set(
            triggeredDetections.flatMap(
                detection => detection.eventIds ?? []
            )
        )
    ];

    return {
        userId: userIds[0] ?? null,

        riskScore: score,

        riskLevel,

        threatCategories,

        totalTriggeredRules: triggeredDetections.length,

        explanations,

        recommendations,

        eventIds,

        scoreBreakdown: breakdown,

        assessedAt: new Date(),

        assessmentStatus: "COMPLETED",

        metadata: {
            scoringVersion: "1.0",
            model: "RULE_BASED_MULTI_SIGNAL"
        }
    };
};