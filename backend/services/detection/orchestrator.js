import {
    detectOffHoursLogin,
    detectUnusualEventFrequency,
    detectBruteForce,
    detectNewDeviceLogin,
    detectFailedAttemptsFollowedByLogin,
    detectUnusualLocation,
    detectImpossibleTravel,
    detectRestrictedResourceAccess,
    detectAbnormalDataAccessVolume,
    detectLargeOutboundTransfer,
    detectSuspiciousOutboundConnection
} from "./index.js";

import { assessRisk } from "./riskEngine.js";


const getId = value => value?.toString() ?? null;


const validateUserEvents = (events, userProfile) => {

    if (!Array.isArray(events)) {
        throw new Error("Events must be an array");
    }

    if (!userProfile) {
        throw new Error("User profile is required");
    }

    const profileId = getId(userProfile._id);

    const userIds = [
        ...new Set(
            events
                .map(event => getId(event.userId))
                .filter(Boolean)
        )
    ];

    if (userIds.length > 1) {
        throw new Error(
            "Events from multiple users cannot be processed together"
        );
    }

    if (
        profileId &&
        userIds.length === 1 &&
        profileId !== userIds[0]
    ) {
        throw new Error(
            "User profile does not match security events"
        );
    }

    return userIds[0] ?? profileId;
};


export const analyzeUserActivity = (
    events,
    userProfile,
    options = {}
) => {

    const userId = validateUserEvents(
        events,
        userProfile
    );

    const detections = [];

    // 1. Time-based detection
    const loginEvents = events.filter(
        event => event.eventType === "LOGIN"
    );

    for (const event of loginEvents) {

        detections.push(
            detectOffHoursLogin(
                event,
                userProfile,
                options.timeRules
            )
        );

        detections.push(
            detectNewDeviceLogin(
                event,
                userProfile
            )
        );

        detections.push(
            detectUnusualLocation(
                event,
                userProfile
            )
        );
    }

    detections.push(
        detectUnusualEventFrequency(
            events,
            options.frequencyRules
        )
    );


    // 2. Authentication detection
    detections.push(
        detectBruteForce(
            events,
            options.authenticationRules
        )
    );

    detections.push(
        detectFailedAttemptsFollowedByLogin(
            events,
            options.authenticationSequenceRules
        )
    );


    // 3. Location detection
    detections.push(
        detectImpossibleTravel(
            events,
            options.locationRules
        )
    );


    // 4. Data access detection
    const dataAccessEvents = events.filter(
        event => [
            "FILE_ACCESS",
            "FILE_DOWNLOAD",
            "FILE_UPLOAD"
        ].includes(event.eventType)
    );

    for (const event of dataAccessEvents) {

        detections.push(
            detectRestrictedResourceAccess(event)
        );
    }

    detections.push(
        detectAbnormalDataAccessVolume(
            events,
            options.dataAccessRules
        )
    );


    // 5. Network detection
    const networkEvents = events.filter(
        event => event.eventType === "NETWORK_ACTIVITY"
    );

    for (const event of networkEvents) {

        detections.push(
            detectLargeOutboundTransfer(
                event,
                options.networkRules
            )
        );

        detections.push(
            detectSuspiciousOutboundConnection(event)
        );
    }


    // 6. Unified risk assessment
    const riskAssessment = assessRisk(detections);

    return {
        userId,

        totalEventsAnalyzed: events.length,

        totalRulesExecuted: detections.length,

        triggeredDetections: detections.filter(
            detection => detection.triggered
        ),

        riskAssessment,

        analysisStatus: "COMPLETED",

        analyzedAt: new Date()
    };
};