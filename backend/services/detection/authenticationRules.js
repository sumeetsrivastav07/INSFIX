import { createDetectionResult } from "./common.js";


export const detectBruteForce = (
    events,
    options = {}
) => {
    const {
        windowMinutes = 10,
        maxAttempts = 5
    } = options;

    if (!Array.isArray(events)) {
        throw new Error("Events must be an array");
    }

    if (
        !Number.isFinite(windowMinutes) ||
        windowMinutes <= 0 ||
        !Number.isInteger(maxAttempts) ||
        maxAttempts < 1
    ) {
        throw new Error("Invalid brute-force configuration");
    }

    const failedEvents = events
        .filter(event => event.eventType === "FAILED_LOGIN")
        .sort(
            (a, b) =>
                new Date(a.timestamp) - new Date(b.timestamp)
        );

    let left = 0;
    let highestCount = 0;
    let suspiciousEvents = [];

    for (let right = 0; right < failedEvents.length; right++) {

        const currentTime = new Date(
            failedEvents[right].timestamp
        ).getTime();

        if (Number.isNaN(currentTime)) {
            throw new Error("Invalid event timestamp");
        }

        while (
            currentTime -
            new Date(failedEvents[left].timestamp).getTime()
            > windowMinutes * 60 * 1000
        ) {
            left++;
        }

        const count = right - left + 1;

        if (count > highestCount) {
            highestCount = count;

            suspiciousEvents = failedEvents.slice(
                left,
                right + 1
            );
        }
    }

    const triggered = highestCount >= maxAttempts;

    return createDetectionResult({
        ruleId: "BRUTE_FORCE_LOGIN",
        ruleName: "Brute Force Login Detection",
        triggered,
        severity: "CRITICAL",
        userId: suspiciousEvents[0]?.userId,
        eventIds: suspiciousEvents.map(event => event._id),
        description: triggered
            ? `${highestCount} failed login attempts detected within ${windowMinutes} minutes.`
            : "No brute-force activity detected.",
        evidence: {
            failedAttempts: highestCount,
            windowMinutes,
            threshold: maxAttempts
        }
    });
};


export const detectNewDeviceLogin = (
    event,
    userProfile
) => {
    if (!event || !userProfile) {
        throw new Error("Event and user profile are required");
    }

    if (event.eventType !== "LOGIN") {
        return createDetectionResult({
            ruleId: "NEW_DEVICE_LOGIN",
            ruleName: "New Device Login Detection",
            triggered: false,
            severity: "MEDIUM",
            userId: event.userId,
            eventIds: [event._id],
            description: "Event is not a login event."
        });
    }

    const knownDevices = userProfile.knownDevices ?? [
        userProfile.deviceId
    ];

    const deviceId = event.deviceId;

    const isKnownDevice =
        Boolean(deviceId) &&
        knownDevices.includes(deviceId);

    const triggered = !isKnownDevice;

    return createDetectionResult({
        ruleId: "NEW_DEVICE_LOGIN",
        ruleName: "New Device Login Detection",
        triggered,
        severity: "MEDIUM",
        userId: event.userId,
        eventIds: [event._id],
        description: triggered
            ? "Login detected from an unrecognized device."
            : "Login originated from a recognized device.",
        evidence: {
            currentDevice: deviceId ?? "UNKNOWN",
            knownDevices,
            isKnownDevice
        }
    });
};


export const detectFailedAttemptsFollowedByLogin = (
    events,
    options = {}
) => {
    const {
        windowMinutes = 15,
        minFailedAttempts = 3
    } = options;

    if (!Array.isArray(events)) {
        throw new Error("Events must be an array");
    }

    const sortedEvents = [...events].sort(
        (a, b) =>
            new Date(a.timestamp) - new Date(b.timestamp)
    );

    let suspiciousEvents = [];
    let highestFailures = 0;

    for (let i = 0; i < sortedEvents.length; i++) {

        if (sortedEvents[i].eventType !== "LOGIN") {
            continue;
        }

        const loginTime = new Date(
            sortedEvents[i].timestamp
        ).getTime();

        if (Number.isNaN(loginTime)) {
            throw new Error("Invalid event timestamp");
        }

        const precedingFailures = sortedEvents
            .filter(event => {
                if (event.eventType !== "FAILED_LOGIN") {
                    return false;
                }

                const time = new Date(
                    event.timestamp
                ).getTime();

                if (Number.isNaN(time)) {
                    throw new Error("Invalid event timestamp");
                }

                return (
                    time < loginTime &&
                    loginTime - time <= windowMinutes * 60000
                );
            });

        if (precedingFailures.length > highestFailures) {
            highestFailures = precedingFailures.length;

            suspiciousEvents = [
                ...precedingFailures,
                sortedEvents[i]
            ];
        }
    }

    const triggered = highestFailures >= minFailedAttempts;

    return createDetectionResult({
        ruleId: "FAILED_ATTEMPTS_THEN_LOGIN",
        ruleName: "Failed Attempts Followed By Successful Login",
        triggered,
        severity: "HIGH",
        userId: suspiciousEvents[0]?.userId,
        eventIds: suspiciousEvents.map(event => event._id),
        description: triggered
            ? "Multiple failed login attempts were followed by a successful login."
            : "No suspicious login sequence detected.",
        evidence: {
            precedingFailures: highestFailures,
            windowMinutes,
            minimumRequired: minFailedAttempts
        }
    });
};