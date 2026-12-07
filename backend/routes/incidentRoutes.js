import express from "express";

import {
    protect,
    authorizeRoles
} from "../middleware/authMiddleware.js";

import {
    getSecurityAlerts,
    getSecurityAlertById,
    getIncidents,
    getIncidentById,
    updateIncidentStatus,
    addIncidentNote,
    simulateIncidentResponse,
    acknowledgeSecurityAlert
} from "../controllers/incidentController.js";

const router = express.Router();

// All investigation routes require admin authentication.
router.use(protect, authorizeRoles("admin"));

// Security Alerts
router.get("/alerts", getSecurityAlerts);
router.get("/alerts/:id", getSecurityAlertById);
router.patch("/alerts/:id/acknowledge", acknowledgeSecurityAlert);

// Incidents
router.get("/incidents", getIncidents);
router.get("/incidents/:id", getIncidentById);

router.patch("/incidents/:id/status", updateIncidentStatus);

router.post("/incidents/:id/notes", addIncidentNote);

router.post(
    "/incidents/:id/simulate-response",
    simulateIncidentResponse
);

export default router;