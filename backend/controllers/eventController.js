import SecurityEvent from "../models/SecurityEvent.js";
import User from "../models/User.js";

export const createSecurityEvent = async (req, res) => {
    try {
        const {
            eventType,
            category,
            severity,
            timestamp,
            ipAddress,
            deviceId,
            userAgent,
            location,
            action,
            resource,
            resourceDetails,
            networkDetails,
            bytesTransferred,
            status,
            source,
            metadata
        } = req.body;

        // 1. Basic validation
        if (!eventType || !category) {
            return res.status(400).json({
                success: false,
                message: "Event type and category are required"
            });
        }

        // 2. Data access event validation
        const dataAccessEvents = [
            "FILE_ACCESS",
            "FILE_DOWNLOAD",
            "FILE_UPLOAD"
        ];

        if (dataAccessEvents.includes(eventType)) {
            if (
                !resource ||
                !resourceDetails?.resourceType ||
                !resourceDetails?.accessMode
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Data access events require resource, resourceType and accessMode"
                });
            }

            const expectedModes = {
                FILE_ACCESS: ["READ", "WRITE"],
                FILE_DOWNLOAD: ["DOWNLOAD"],
                FILE_UPLOAD: ["UPLOAD"]
            };

            if (!expectedModes[eventType].includes(resourceDetails.accessMode)) {
                return res.status(400).json({
                    success: false,
                    message: "Access mode does not match event type"
                });
            }
        }

        // 3. Network activity validation
        if (eventType === "NETWORK_ACTIVITY") {
            if (
                !networkDetails?.direction ||
                !networkDetails?.protocol ||
                !networkDetails?.connectionStatus
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Network events require direction, protocol and connection status"
                });
            }
        }
        if (
            req.user.role === "admin" &&
            source === "SIMULATOR" &&
            !req.body.userId
        ) {
            return res.status(400).json({
                success: false,
                message: "User ID is required for simulated events"
            });
        }
        if (req.user.role === "admin" && source === "SIMULATOR") {
            if (!req.body.userId) {
                return res.status(400).json({
                    success: false,
                    message: "User ID is required for simulated events"
                });
            }

            const targetUser = await User.findOne({
                _id: req.body.userId,
                isActive: true,
                role: "user"
            });

            if (!targetUser) {
                return res.status(404).json({
                    success: false,
                    message: "Target user not found or inactive"
                });
            }
        }
        // 4. Create event
        const securityEvent = new SecurityEvent({
            userId:
                req.user.role === "admin" && source === "SIMULATOR"
                    ? req.body.userId
                    : req.user._id,
            eventType,
            category,
            severity:
                req.user.role === "admin" && source === "SIMULATOR"
                    ? severity || "LOW"
                    : "LOW",
            timestamp,
            ipAddress,
            deviceId,
            userAgent,
            location,
            action,
            resource,
            resourceDetails,
            networkDetails,
            bytesTransferred,
            status,
            source,
            metadata
        });

        // 5. Save to database
        await securityEvent.save();

        return res.status(201).json({
            success: true,
            message: "Security event recorded successfully",
            event: securityEvent
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid security event data",
                errors: Object.values(error.errors).map(
                    err => err.message
                )
            });
        }

        console.error("Security Event Creation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const getSecurityEvents = async (req, res) => {
    try {
        const {
            eventType,
            category,
            severity,
            status,
            page = 1,
            limit = 20
        } = req.query;

        const filters = {};

        if (eventType) filters.eventType = eventType;
        if (category) filters.category = category;
        if (severity) filters.severity = severity;
        if (status) filters.status = status;

        const currentPage = Math.max(1, Number(page));
        const pageSize = Math.min(100, Math.max(1, Number(limit)));

        const [events, totalEvents] = await Promise.all([
            SecurityEvent.find(filters)
                .populate("userId", "name email role")
                .sort({ timestamp: -1 })
                .skip((currentPage - 1) * pageSize)
                .limit(pageSize)
                .lean(),

            SecurityEvent.countDocuments(filters)
        ]);
        const normalizedEvents = events.map((event) => {
            let severity = event.severity;

            if (!severity) {
                if (event.eventType === "FAILED_LOGIN") {
                    severity = "MEDIUM";
                } else if (
                    event.resourceDetails?.sensitivity === "RESTRICTED"
                ) {
                    severity = "HIGH";
                } else if (
                    event.eventType === "NETWORK_ACTIVITY" &&
                    event.bytesTransferred >= 100_000_000
                ) {
                    severity = "CRITICAL";
                } else if (
                    event.action?.toLowerCase().includes("unusual login")
                ) {
                    severity = "HIGH";
                } else if (
                    event.action?.toLowerCase().includes("new device")
                ) {
                    severity = "MEDIUM";
                } else {
                    severity = "LOW";
                }
            }

            return {
                ...event,
                severity
            };
        });
        return res.status(200).json({
            success: true,
            data: normalizedEvents,
            pagination: {
                currentPage,
                pageSize,
                totalEvents,
                totalPages: Math.ceil(totalEvents / pageSize)
            }
        });

    } catch (error) {
        console.error("Fetch Security Events Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch security events"
        });
    }
};