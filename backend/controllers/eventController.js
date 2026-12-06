import SecurityEvent from "../models/SecurityEvent.js";
import User from "../models/User.js";

export const createSecurityEvent = async (req, res) => {
    try {
        const {
            eventType,
            category,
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