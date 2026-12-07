import { createDetectionResult } from "./common.js";


const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {

    const toRadians = degrees => degrees * Math.PI / 180;

    const earthRadius = 6371;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    return 2 * earthRadius *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};


export const detectUnusualLocation = (
    event,
    userProfile
) => {

    if (!event || !userProfile) {
        throw new Error("Event and user profile are required");
    }

    if (event.eventType !== "LOGIN") {
        return createDetectionResult({
            ruleId: "UNUSUAL_LOCATION",
            ruleName: "Unusual Location Detection",
            triggered: false,
            severity: "HIGH",
            userId: event.userId,
            eventIds: [event._id],
            description: "Event is not a login event."
        });
    }

    const currentLocation = event.location ?? {};
    const usualLocation = userProfile.location ?? {};

    const currentCountry = currentLocation.country;
    const usualCountry = usualLocation.country;

    const triggered =
        Boolean(currentCountry && usualCountry) &&
        currentCountry.toLowerCase() !==
        usualCountry.toLowerCase();

    return createDetectionResult({
        ruleId: "UNUSUAL_LOCATION",
        ruleName: "Unusual Location Detection",
        triggered,
        severity: "HIGH",
        userId: event.userId,
        eventIds: [event._id],
        description: triggered
            ? "Login detected from an unusual country."
            : "Login location matches the expected country or cannot be verified.",
        evidence: {
            currentCountry: currentCountry ?? null,
            expectedCountry: usualCountry ?? null
        }
    });
};


export const detectImpossibleTravel = (
    events,
    options = {}
) => {

    const {
        minSpeedKmh = 900
    } = options;

    if (!Array.isArray(events)) {
        throw new Error("Events must be an array");
    }

    if (!Number.isFinite(minSpeedKmh) || minSpeedKmh <= 0) {
        throw new Error("Invalid travel speed threshold");
    }

    const loginEvents = events
        .filter(event =>
            event.eventType === "LOGIN" &&
            Number.isFinite(event.location?.latitude) &&
            Number.isFinite(event.location?.longitude)
        )
        .sort(
            (a, b) =>
                new Date(a.timestamp) - new Date(b.timestamp)
        );

    let suspiciousPair = null;
    let highestSpeed = 0;

    for (let i = 1; i < loginEvents.length; i++) {

        const previous = loginEvents[i - 1];
        const current = loginEvents[i];

        const previousTime = new Date(
            previous.timestamp
        ).getTime();

        const currentTime = new Date(
            current.timestamp
        ).getTime();

        if (
            Number.isNaN(previousTime) ||
            Number.isNaN(currentTime)
        ) {
            throw new Error("Invalid event timestamp");
        }

        const hoursElapsed =
            (currentTime - previousTime) / 3600000;

        if (hoursElapsed <= 0) {
            continue;
        }

        const distance = calculateDistanceKm(
            previous.location.latitude,
            previous.location.longitude,
            current.location.latitude,
            current.location.longitude
        );

        const speed = distance / hoursElapsed;

        if (speed > highestSpeed) {
            highestSpeed = speed;

            suspiciousPair = [previous, current];
        }
    }

    const triggered = highestSpeed > minSpeedKmh;

    return createDetectionResult({
        ruleId: "IMPOSSIBLE_TRAVEL",
        ruleName: "Impossible Travel Detection",
        triggered,
        severity: "CRITICAL",
        userId: suspiciousPair?.[0]?.userId,
        eventIds: suspiciousPair?.map(event => event._id) ?? [],
        description: triggered
            ? "Login activity indicates geographically implausible travel."
            : "No impossible travel pattern detected.",
        evidence: {
            estimatedSpeedKmh: Number(highestSpeed.toFixed(2)),
            thresholdKmh: minSpeedKmh,
            distanceBasedOnCoordinates: true
        }
    });
};