import SecurityEvent from "../models/SecurityEvent.js";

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

        // Validate mandatory fields
        if (!eventType || !category) {
            return res.status(400).json({
                success: false,
                message: "Event type and category are required"
            });
        }

        // Create event using authenticated user's ID
        const securityEvent = new SecurityEvent({
            userId: req.user._id,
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