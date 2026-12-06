import express from "express";

import { createSecurityEvent } from "../controllers/eventController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Submit a security event (authenticated users only)
router.post("/", protect, createSecurityEvent);

export default router;