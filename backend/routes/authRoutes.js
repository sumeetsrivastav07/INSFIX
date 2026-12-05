import express from "express";

import {
    registerUser,
    registerAdmin,
    loginUser
} from "../controllers/authController.js";

const router = express.Router();

// Public user registration
router.post("/register", registerUser);

// Secure admin registration
router.post("/register-admin", registerAdmin);


// Login for Admin and Regular Users
router.post("/login", loginUser);


export default router;