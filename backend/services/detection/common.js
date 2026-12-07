export const createDetectionResult = ({
    ruleId,
    ruleName,
    triggered,
    severity,
    userId,
    eventIds = [],
    description,
    evidence = {}
}) => ({
    ruleId,
    ruleName,
    triggered,
    severity: triggered ? severity : "LOW",
    userId: userId?.toString() ?? null,
    eventIds: eventIds
        .filter(Boolean)
        .map(id => id.toString()),
    description,
    evidence,
    detectedAt: new Date()
});


export const validateTimestamp = timestamp => {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid event timestamp");
    }

    return date;
};


export const getUserId = event =>
    event?.userId?.toString() ?? null;