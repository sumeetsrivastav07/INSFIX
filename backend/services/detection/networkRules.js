import { createDetectionResult } from "./common.js";


export const detectLargeOutboundTransfer = (
    event,
    options = {}
) => {

    const {
        maxBytes = 100 * 1024 * 1024
    } = options;

    if (!event) {
        throw new Error("Event is required");
    }

    if (!Number.isFinite(maxBytes) || maxBytes < 0) {
        throw new Error("Invalid outbound transfer threshold");
    }

    const isOutbound =
        event.eventType === "NETWORK_ACTIVITY" &&
        event.networkDetails?.direction === "OUTBOUND";

    const bytesTransferred =
        Number(event.bytesTransferred ?? 0);

    if (
        !Number.isFinite(bytesTransferred) ||
        bytesTransferred < 0
    ) {
        throw new Error("Invalid bytes transferred value");
    }

    const triggered =
        isOutbound && bytesTransferred > maxBytes;

    return createDetectionResult({
        ruleId: "LARGE_OUTBOUND_TRANSFER",
        ruleName: "Large Outbound Transfer Detection",
        triggered,
        severity: "CRITICAL",
        userId: event.userId,
        eventIds: [event._id],
        description: triggered
            ? "Unusually large outbound data transfer detected."
            : "No unusually large outbound transfer detected.",
        evidence: {
            bytesTransferred,
            megabytesTransferred: Number(
                (bytesTransferred / (1024 * 1024)).toFixed(2)
            ),
            thresholdBytes: maxBytes,
            direction: event.networkDetails?.direction ?? null
        }
    });
};


export const detectSuspiciousOutboundConnection = event => {

    if (!event) {
        throw new Error("Event is required");
    }

    const network = event.networkDetails ?? {};

    const isOutbound =
        event.eventType === "NETWORK_ACTIVITY" &&
        network.direction === "OUTBOUND";

    const isBlocked =
        network.connectionStatus === "BLOCKED";

    const isFailed =
        network.connectionStatus === "FAILED";

    const triggered = isOutbound && (isBlocked || isFailed);

    return createDetectionResult({
        ruleId: "SUSPICIOUS_OUTBOUND_CONNECTION",
        ruleName: "Suspicious Outbound Connection Detection",
        triggered,
        severity: "MEDIUM",
        userId: event.userId,
        eventIds: [event._id],
        description: triggered
            ? "Failed or blocked outbound network connection detected."
            : "No suspicious outbound connection detected.",
        evidence: {
            direction: network.direction ?? null,
            connectionStatus: network.connectionStatus ?? null,
            destination: network.destinationHostname ??
                network.destinationIp ?? null,
            protocol: network.protocol ?? null
        }
    });
};