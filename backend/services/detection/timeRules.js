import { createDetectionResult } from "./common.js";

const createDetectionResult = ({
    ruleId,
    ruleName,
    triggered,
    severity,
    userId,
    eventIds,
    description,
    evidence
}) => ({
    ruleId,
    ruleName,
    triggered,
    severity: triggered ? severity : "LOW",
    userId: userId?.toString() ?? null,
    eventIds: eventIds.map(id => id?.toString()),
    description,
    evidence,
    detectedAt: new Date()
});


const getHourInTimezone = (timestamp, timezone) => {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid event timestamp");
    }

    const hour = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        hour: "2-digit",
        hourCycle: "h23"
    }).format(date);

    return Number(hour);
};


export const detectOffHoursLogin = (
    event,
    userProfile,
    options = {}
) => {
    const {
        timezone = "Asia/Kolkata"
    } = options;

    if (!event || !userProfile) {
        throw new Error("Event and user profile are required");
    }

    if (event.eventType !== "LOGIN") {
        return createDetectionResult({
            ruleId: "OFF_HOURS_LOGIN",
            ruleName: "Off-Hours Login Detection",
            triggered: false,
            severity: "HIGH",
            userId: event.userId,
            eventIds: event._id ? [event._id] : [],
            description: "Event is not a login event.",
            evidence: {}
        });
    }

    const loginHour = getHourInTimezone(
        event.timestamp,
        timezone
    );

    const usualLoginHour = userProfile.usualLoginHour;
    const usualLogoutHour = userProfile.usualLogoutHour;

    if (
        !Number.isInteger(usualLoginHour) ||
        !Number.isInteger(usualLogoutHour) ||
        usualLoginHour < 0 ||
        usualLoginHour > 23 ||
        usualLogoutHour < 0 ||
        usualLogoutHour > 23
    ) {
        throw new Error("Invalid user working-hour profile");
    }

    const isWithinWorkingHours =
        usualLoginHour < usualLogoutHour
            ? loginHour >= usualLoginHour &&
              loginHour < usualLogoutHour
            : loginHour >= usualLoginHour ||
              loginHour < usualLogoutHour;

    const triggered = !isWithinWorkingHours;

    return createDetectionResult({
        ruleId: "OFF_HOURS_LOGIN",
        ruleName: "Off-Hours Login Detection",
        triggered,
        severity: "HIGH",
        userId: event.userId,
        eventIds: event._id ? [event._id] : [],
        description: triggered
            ? "User logged in outside expected working hours."
            : "Login occurred within expected working hours.",
        evidence: {
            loginHour,
            timezone,
            usualLoginHour,
            usualLogoutHour
        }
    });
};


export const detectUnusualEventFrequency = (
    events,
    options = {}
) => {
    const {
        windowMinutes = 5,
        maxEvents = 20
    } = options;

    if (!Array.isArray(events)) {
        throw new Error("Events must be provided as an array");
    }

    if (
        !Number.isFinite(windowMinutes) ||
        windowMinutes <= 0 ||
        !Number.isInteger(maxEvents) ||
        maxEvents < 1
    ) {
        throw new Error("Invalid event frequency configuration");
    }

    if (events.length === 0) {
        return createDetectionResult({
            ruleId: "UNUSUAL_EVENT_FREQUENCY",
            ruleName: "Unusual Event Frequency Detection",
            triggered: false,
            severity: "MEDIUM",
            userId: null,
            eventIds: [],
            description: "No events available for frequency analysis.",
            evidence: {
                eventCount: 0,
                windowMinutes,
                maxEvents
            }
        });
    }

    const sortedEvents = [...events].sort(
        (a, b) =>
            new Date(a.timestamp).getTime() -
            new Date(b.timestamp).getTime()
    );

    let highestCount = 0;
    let suspiciousWindowEvents = [];

    let left = 0;

    for (let right = 0; right < sortedEvents.length; right++) {
        const currentTime = new Date(
            sortedEvents[right].timestamp
        ).getTime();

        if (Number.isNaN(currentTime)) {
            throw new Error("Invalid event timestamp");
        }

        while (
            currentTime -
            new Date(sortedEvents[left].timestamp).getTime()
            > windowMinutes * 60 * 1000
        ) {
            left++;
        }

        const currentCount = right - left + 1;

        if (currentCount > highestCount) {
            highestCount = currentCount;

            suspiciousWindowEvents = sortedEvents.slice(
                left,
                right + 1
            );
        }
    }

    const triggered = highestCount > maxEvents;

    const userIds = [
        ...new Set(
            suspiciousWindowEvents.map(event =>
                event.userId?.toString()
            ).filter(Boolean)
        )
    ];

    const userId = userIds.length === 1
        ? userIds[0]
        : null;

    return createDetectionResult({
        ruleId: "UNUSUAL_EVENT_FREQUENCY",
        ruleName: "Unusual Event Frequency Detection",
        triggered,
        severity: "MEDIUM",
        userId,
        eventIds: suspiciousWindowEvents.map(
            event => event._id
        ).filter(Boolean),
        description: triggered
            ? `Detected ${highestCount} events within ${windowMinutes} minutes.`
            : "Event frequency is within the configured threshold.",
        evidence: {
            eventCount: highestCount,
            windowMinutes,
            maxEvents
        }
    });
};