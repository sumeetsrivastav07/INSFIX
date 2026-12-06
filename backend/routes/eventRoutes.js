import express from "express";

import {
    createSecurityEvent,
    getSecurityEvents
} from "../controllers/eventController.js";

import {
    protect,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Submit a security event (authenticated users only)
router.post("/", protect, createSecurityEvent);

router.get("/", protect, authorizeRoles("admin"), getSecurityEvents);

export default router;