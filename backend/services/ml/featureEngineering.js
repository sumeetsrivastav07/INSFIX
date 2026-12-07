const getHour = (date) => new Date(date).getHours();

const getBytes = (event) => {
    return Number(
        event.bytesTransferred ??
        event.networkDetails?.bytesTransferred ??
        event.resourceDetails?.size ??
        0
    );
};

const isOutbound = (event) => {
    const direction = event.networkDetails?.direction?.toLowerCase();

    return (
        direction === "outbound" ||
        direction === "upload" ||
        direction === "egress"
    );
};

export const extractBehavioralFeatures = (
    events,
    userProfile
) => {
    if (!Array.isArray(events) || events.length === 0) {
        throw new Error("Events must be a non-empty array");
    }

    if (!userProfile?.userId) {
        throw new Error("Valid user profile is required");
    }

    const usualLoginHour = Number(userProfile.usualLoginHour);

    if (
        !Number.isInteger(usualLoginHour) ||
        usualLoginHour < 0 ||
        usualLoginHour > 23
    ) {
        throw new Error("Invalid user working-hour profile");
    }

    const loginEvents = events.filter(
        event => event.eventType === "LOGIN"
    );

    const failedLoginEvents = events.filter(
        event => event.eventType === "FAILED_LOGIN"
    );

    const fileAccessEvents = events.filter(
        event => event.eventType === "FILE_ACCESS"
    );

    const downloadEvents = events.filter(
        event => event.eventType === "FILE_DOWNLOAD"
    );

    const outboundEvents = events.filter(
        event =>
            event.eventType === "NETWORK_ACTIVITY" &&
            isOutbound(event)
    );

    // 1. Login frequency
    const loginFrequency = loginEvents.length;

    // 2. Failed login rate
    const totalLoginAttempts =
        loginEvents.length + failedLoginEvents.length;

    const failedLoginRate =
        totalLoginAttempts === 0
            ? 0
            : failedLoginEvents.length / totalLoginAttempts;

    // 3. Unusual login hour ratio
    const unusualLoginCount = loginEvents.filter(event => {
        const hour = getHour(event.timestamp);

        return Math.abs(hour - usualLoginHour) > 2;
    }).length;

    const unusualLoginHourRatio =
        loginFrequency === 0
            ? 0
            : unusualLoginCount / loginFrequency;

    // 4. Unique device count
    const uniqueDeviceCount = new Set(
        events
            .map(event => event.deviceId)
            .filter(Boolean)
    ).size;

    // 5. File access frequency
    const fileAccessFrequency = fileAccessEvents.length;

    // 6. Download volume
    const downloadVolume = downloadEvents.reduce(
        (total, event) => total + getBytes(event),
        0
    );

    // 7. Outbound data volume
    const outboundDataVolume = outboundEvents.reduce(
        (total, event) => total + getBytes(event),
        0
    );

    const features = {
        loginFrequency,
        failedLoginRate,
        unusualLoginHourRatio,
        uniqueDeviceCount,
        fileAccessFrequency,
        downloadVolume,
        outboundDataVolume
    };

    // Validate numerical feature values
    for (const [key, value] of Object.entries(features)) {
        if (!Number.isFinite(value) || value < 0) {
            throw new Error(`Invalid behavioral feature: ${key}`);
        }
    }

    return {
        userId: userProfile.userId,
        totalEvents: events.length,
        features,
        extractedAt: new Date()
    };
};