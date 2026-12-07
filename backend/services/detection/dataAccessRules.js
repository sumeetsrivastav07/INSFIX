import { createDetectionResult } from "./common.js";


export const detectRestrictedResourceAccess = event => {

    if (!event) {
        throw new Error("Event is required");
    }

    const sensitivity =
        event.resourceDetails?.sensitivity;

    const triggered = [
        "CONFIDENTIAL",
        "RESTRICTED"
    ].includes(sensitivity);

    return createDetectionResult({
        ruleId: "RESTRICTED_RESOURCE_ACCESS",
        ruleName: "Restricted Resource Access Detection",
        triggered,
        severity: "HIGH",
        userId: event.userId,
        eventIds: [event._id],
        description: triggered
            ? `Access to a ${sensitivity.toLowerCase()} resource detected.`
            : "No restricted resource access detected.",
        evidence: {
            resource: event.resource ?? null,
            sensitivity: sensitivity ?? null,
            accessMode: event.resourceDetails?.accessMode ?? null
        }
    });
};


export const detectAbnormalDataAccessVolume = (
    events,
    options = {}
) => {

    const {
        maxAccessEvents = 30,
        windowMinutes = 10
    } = options;

    if (!Array.isArray(events)) {
        throw new Error("Events must be an array");
    }

    if (
        !Number.isInteger(maxAccessEvents) ||
        maxAccessEvents < 1 ||
        !Number.isFinite(windowMinutes) ||
        windowMinutes <= 0
    ) {
        throw new Error("Invalid data access configuration");
    }

    const accessEvents = events
        .filter(event =>
            ["FILE_ACCESS", "FILE_DOWNLOAD", "FILE_UPLOAD"]
                .includes(event.eventType)
        )
        .sort(
            (a, b) =>
                new Date(a.timestamp) - new Date(b.timestamp)
        );

    let left = 0;
    let highestCount = 0;
    let suspiciousEvents = [];

    for (let right = 0; right < accessEvents.length; right++) {

        const currentTime = new Date(
            accessEvents[right].timestamp
        ).getTime();

        if (Number.isNaN(currentTime)) {
            throw new Error("Invalid event timestamp");
        }

        while (
            currentTime -
            new Date(accessEvents[left].timestamp).getTime()
            > windowMinutes * 60000
        ) {
            left++;
        }

        const count = right - left + 1;

        if (count > highestCount) {
            highestCount = count;

            suspiciousEvents = accessEvents.slice(
                left,
                right + 1
            );
        }
    }

    const triggered = highestCount > maxAccessEvents;

    return createDetectionResult({
        ruleId: "ABNORMAL_DATA_ACCESS_VOLUME",
        ruleName: "Abnormal Data Access Volume Detection",
        triggered,
        severity: "HIGH",
        userId: suspiciousEvents[0]?.userId,
        eventIds: suspiciousEvents.map(event => event._id),
        description: triggered
            ? `Detected ${highestCount} data access events within ${windowMinutes} minutes.`
            : "Data access volume is within the configured threshold.",
        evidence: {
            accessCount: highestCount,
            windowMinutes,
            threshold: maxAccessEvents
        }
    });
};