import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/User.js";
import SecurityEvent from "../models/SecurityEvent.js";
import normalUsers from "../simulator/data/normalUsers.js";

import {
    extractBehavioralFeatures
} from "../services/ml/featureEngineering.js";


const runTest = async () => {
    try {
        await connectDB();

        console.log("\n========== FEATURE ENGINEERING TEST ==========\n");

        // 1. Fetch test user
        const user = await User.findById(
            "6b142493301be8aeb0f668d6"
        );

        if (!user) {
            throw new Error("Test user not found");
        }

        console.log("PASS: Test user found");

        // 2. Fetch behavioral profile
        const userProfile = normalUsers.find(
            profile =>
                profile.userId.toString() === user._id.toString()
        );

        if (!userProfile) {
            throw new Error("Behavioral profile not found");
        }

        console.log("PASS: Behavioral profile found");

        // 3. Fetch events
        const events = await SecurityEvent.find({
            userId: user._id
        })
            .sort({ timestamp: 1 })
            .limit(100);

        if (!events.length) {
            throw new Error("No security events found");
        }

        console.log(`PASS: ${events.length} events fetched`);

        // 4. Extract features
        const result = extractBehavioralFeatures(
            events,
            userProfile
        );

        console.log("\nExtracted Behavioral Features:\n");

        console.table(result.features);

        // 5. Validate feature vector
        const featureValues = Object.values(result.features);

        if (
            featureValues.length !== 7 ||
            featureValues.some(value => !Number.isFinite(value))
        ) {
            throw new Error("Feature vector validation failed");
        }

        console.log("PASS: Feature vector validation");

        console.log("\n========== FEATURE ENGINEERING PASSED ==========\n");

    } catch (error) {
        console.error("\nTEST FAILED:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

runTest();