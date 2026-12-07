const RISK_LEVELS = {
    LOW: { min: 0, max: 29 },
    MEDIUM: { min: 30, max: 59 },
    HIGH: { min: 60, max: 79 },
    CRITICAL: { min: 80, max: 100 }
};


const SEVERITY_SCORES = {
    LOW: 15,
    MEDIUM: 35,
    HIGH: 60,
    CRITICAL: 80
};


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
        "Review repeated authentication failures.",
        "Temporarily restrict suspicious authentication attempts."
    ],

    NEW_DEVICE_LOGIN: [
        "Verify the new device with the account owner.",
        "Review recent account activity."
    ],

    FAILED_ATTEMPTS_THEN_LOGIN: [
        "Verify the successful login with the account owner.",
        "Investigate possible account compromise."
    ],

    OFF_HOURS_LOGIN: [
        "Verify whether the login was expected.",
        "Review the associated session."
    ],

    UNUSUAL_LOCATION: [
        "Verify the user's login location.",
        "Investigate possible unauthorized access."
    ],

    IMPOSSIBLE_TRAVEL: [
        "Investigate both login sessions.",
        "Check whether a VPN or proxy explains the location change."
    ],

    RESTRICTED_RESOURCE_ACCESS: [
        "Review the user's resource authorization.",
        "Audit related data access activity."
    ],

    ABNORMAL_DATA_ACCESS_VOLUME: [
        "Investigate unusually high data access volume.",
        "Review the accessed resources."
    ],

    LARGE_OUTBOUND_TRANSFER: [
        "Investigate the outbound destination.",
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


// Combine multiple occurrences of the same detection rule.
const groupDetectionsByRule = detections => {

    const grouped = new Map();

    for (const detection of detections) {

        const existing = grouped.get(detection.ruleId);

        if (!existing) {
            grouped.set(detection.ruleId, {
                ...detection,
                eventIds: [...new Set(detection.eventIds ?? [])],
                occurrences: 1
            });

            continue;
        }

        existing.occurrences += 1;

        existing.eventIds = [
            ...new Set([
                ...existing.eventIds,
                ...(detection.eventIds ?? [])
            ])
        ];
    }

    return [...grouped.values()];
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
                additionalSignals: 0,
                categoryDiversity: 0
            }
        };
    }

    const severityValues = detections.map(
        detection =>
            SEVERITY_SCORES[detection.severity]
    );

    const strongestSignal = Math.max(...severityValues);

    // Additional unique rules contribute limited points.
    const additionalSignals = Math.min(
        Math.max(0, detections.length - 1) * 5,
        10
    );

    const categories = getThreatCategories(detections);

    // Additional threat categories contribute limited points.
    const categoryDiversity = Math.min(
        Math.max(0, categories.length - 1) * 5,
        10
    );

    const rawScore =
        strongestSignal +
        additionalSignals +
        categoryDiversity;

    const score = Math.min(100, rawScore);

    return {
        score,
        breakdown: {
            strongestSignal,
            additionalSignals,
            categoryDiversity
        }
    };
};


export const assessRisk = (detections) => {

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

    // Prevent repeated instances of the same rule
    // from artificially inflating the risk score.
    const uniqueDetections =
        groupDetectionsByRule(triggeredDetections);

    const {
        score,
        breakdown
    } = calculateRiskScore(uniqueDetections);

    const riskLevel = getRiskLevel(score);

    const threatCategories =
        getThreatCategories(uniqueDetections);

    const recommendations =
        getRecommendations(uniqueDetections);

    const explanations = uniqueDetections.map(
        detection => ({
            ruleId: detection.ruleId,
            ruleName: detection.ruleName,
            severity: detection.severity,
            description: detection.description,
            evidence: detection.evidence,
            occurrences: detection.occurrences,
            contributingEvents: detection.eventIds
        })
    );

    const eventIds = [
        ...new Set(
            uniqueDetections.flatMap(
                detection => detection.eventIds
            )
        )
    ];

    return {

        userId: userIds[0] ?? null,

        riskScore: score,

        riskLevel,

        threatCategories,

        totalTriggeredRules: uniqueDetections.length,

        totalDetectionOccurrences: triggeredDetections.length,

        explanations,

        recommendations,

        eventIds,

        scoreBreakdown: breakdown,

        assessedAt: new Date(),

        assessmentStatus: "COMPLETED",

        metadata: {
            scoringVersion: "2.0",
            model: "RULE_BASED_MULTI_SIGNAL",
            uniqueRuleAggregation: true
        }
    };
};