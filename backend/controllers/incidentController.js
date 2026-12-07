import SecurityAlert from "../models/SecurityAlert.js";
import Incident from "../models/Incident.js";

// ==========================================
// 1. GET ALL SECURITY ALERTS
// ==========================================

export const getSecurityAlerts = async (req, res) => {
    try {
        const {
            status,
            severity,
            page = 1,
            limit = 10
        } = req.query;

        const filter = {};

        if (status) filter.status = status;
        if (severity) filter.severity = severity;

        const skip = (Number(page) - 1) * Number(limit);

        const [alerts, total] = await Promise.all([
            SecurityAlert.find(filter)
                .populate("userId", "name email")
                .sort({ detectedAt: -1 })
                .skip(skip)
                .limit(Number(limit)),

            SecurityAlert.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            total,
            page: Number(page),
            pages: Math.ceil(total / Number(limit)),
            alerts
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 2. GET SINGLE ALERT
// ==========================================

export const getSecurityAlertById = async (req, res) => {
    try {
        const alert = await SecurityAlert.findById(req.params.id)
            .populate("userId", "name email")
            .populate("incidentId")
            .populate("eventIds");

        if (!alert) {
            return res.status(404).json({
                success: false,
                message: "Security alert not found"
            });
        }

        res.status(200).json({
            success: true,
            alert
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 3. GET ALL INCIDENTS
// ==========================================

export const getIncidents = async (req, res) => {
    try {
        const {
            status,
            severity,
            page = 1,
            limit = 10
        } = req.query;

        const filter = {};

        if (status) filter.status = status;
        if (severity) filter.severity = severity;

        const skip = (Number(page) - 1) * Number(limit);

        const [incidents, total] = await Promise.all([
            Incident.find(filter)
                .populate("userId", "name email")
                .populate("alertIds")
                .sort({ lastUpdatedAt: -1 })
                .skip(skip)
                .limit(Number(limit)),

            Incident.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            total,
            page: Number(page),
            pages: Math.ceil(total / Number(limit)),
            incidents
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 4. GET INCIDENT DETAILS
// ==========================================

export const getIncidentById = async (req, res) => {
    try {
        const incident = await Incident.findById(req.params.id)
            .populate("userId", "name email")
            .populate("alertIds")
            .populate("eventIds")
            .populate("timeline.performedBy", "name email");

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        res.status(200).json({
            success: true,
            incident
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 5. UPDATE INCIDENT STATUS
// ==========================================

export const updateIncidentStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "OPEN",
            "INVESTIGATING",
            "RESOLVED",
            "FALSE_POSITIVE"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid incident status"
            });
        }

        const incident = await Incident.findById(req.params.id);

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        incident.status = status;

        if (status === "RESOLVED") {
            incident.resolvedAt = new Date();
        } else {
            incident.resolvedAt = null;
        }

        const actionType = {
            OPEN: "STATUS_CHANGED",
            INVESTIGATING: "INVESTIGATION_STARTED",
            RESOLVED: "INCIDENT_RESOLVED",
            FALSE_POSITIVE: "FALSE_POSITIVE_MARKED"
        }[status];

        incident.timeline.push({
            actionType,
            description: `Incident status changed to ${status}.`,
            performedBy: req.user._id,
            timestamp: new Date()
        });

        incident.lastUpdatedAt = new Date();

        await incident.save();

        res.status(200).json({
            success: true,
            message: "Incident status updated successfully",
            incident
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 6. ADD INVESTIGATION NOTE
// ==========================================

export const addIncidentNote = async (req, res) => {
    try {
        const { note } = req.body;

        if (!note || typeof note !== "string" || !note.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid investigation note is required"
            });
        }

        if (note.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Note cannot exceed 2000 characters"
            });
        }

        const incident = await Incident.findById(req.params.id);

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        incident.timeline.push({
            actionType: "NOTE_ADDED",
            description: note.trim(),
            performedBy: req.user._id,
            timestamp: new Date()
        });

        incident.lastUpdatedAt = new Date();

        await incident.save();

        res.status(201).json({
            success: true,
            message: "Investigation note added",
            incident
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 7. SIMULATE SECURITY RESPONSE
// ==========================================

export const simulateIncidentResponse = async (req, res) => {
    try {
        const incident = await Incident.findById(req.params.id);

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        if (incident.status === "RESOLVED" ||
            incident.status === "FALSE_POSITIVE") {
            return res.status(400).json({
                success: false,
                message: "Cannot simulate response for a closed incident"
            });
        }

        incident.status = "CONTAINMENT_SIMULATED";
        incident.responseStatus = "SIMULATED";

        incident.timeline.push({
            actionType: "RESPONSE_SIMULATED",
            description:
                "A simulated security response was executed. No real account, session, or network action was performed.",
            performedBy: req.user._id,
            metadata: {
                simulation: true,
                realActionPerformed: false
            },
            timestamp: new Date()
        });

        incident.lastUpdatedAt = new Date();

        await incident.save();

        res.status(200).json({
            success: true,
            message: "Security response simulation completed",
            simulation: {
                executed: true,
                realActionPerformed: false,
                responseStatus: incident.responseStatus
            },
            incident
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==========================================
// 8. ACKNOWLEDGE SECURITY ALERT
// ==========================================

export const acknowledgeSecurityAlert = async (req, res) => {
    try {
        const alert = await SecurityAlert.findById(req.params.id);

        if (!alert) {
            return res.status(404).json({
                success: false,
                message: "Security alert not found"
            });
        }

        if (alert.status !== "OPEN") {
            return res.status(400).json({
                success: false,
                message: "Only open alerts can be acknowledged"
            });
        }

        alert.status = "ACKNOWLEDGED";

        await alert.save();

        res.status(200).json({
            success: true,
            message: "Security alert acknowledged",
            alert
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};