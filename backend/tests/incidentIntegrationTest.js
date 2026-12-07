import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/User.js";
import SecurityEvent from "../models/SecurityEvent.js";
import SecurityAlert from "../models/SecurityAlert.js";
import Incident from "../models/Incident.js";

import normalUsers from "../simulator/data/normalUsers.js";

import {
    runSecurityInvestigation
} from "../services/incident/workflowService.js";


const runTest = async () => {
    try {
        await connectDB();

        console.log("\n========== INSFIX INTEGRATION TEST ==========\n");

        // 1. Fetch test user
        const user = await User.findById(
            "6b142493301be8aeb0f668d6"
        );

        if (!user) {
            throw new Error("Test user not found in MongoDB");
        }

        console.log("PASS: Test user found");


        // 2. Fetch behavioral profile
        const userProfile = normalUsers.find(
            profile =>
                profile.userId.toString() === user._id.toString()
        );

        if (!userProfile) {
            throw new Error("Behavioral profile not found for test user");
        }

        console.log("PASS: Behavioral profile found");


        // 3. Fetch existing security events
        const events = await SecurityEvent.find({
            userId: user._id
        })
            .sort({ timestamp: 1 })
            .limit(100);

        if (events.length === 0) {
            throw new Error(
                "No security events found. Run suspiciousEventGenerator first."
            );
        }

        console.log(`PASS: ${events.length} events fetched`);


        // 4. Execute security investigation
        const result = await runSecurityInvestigation(
            events,
            userProfile
        );

        if (!result.success) {
            throw new Error("Security investigation failed");
        }

        console.log("PASS: Investigation executed");

        console.log(
            `Triggered detections: ${result.analysis.triggeredDetections.length}`
        );


        if (!result.incident) {
            console.log(
                "No incident generated. No suspicious activity detected."
            );
            return;
        }


        // 5. Verify alert persistence
        const alerts = await SecurityAlert.find({
            userId: user._id
        });

        if (alerts.length === 0) {
            throw new Error("Security alerts were not persisted");
        }

        console.log(`PASS: ${alerts.length} alerts found`);


        // 6. Verify incident persistence
        const incident = await Incident.findById(
            result.incident._id
        );

        if (!incident) {
            throw new Error("Incident was not persisted");
        }

        console.log("PASS: Incident persisted");

        console.log(`Incident ID: ${incident._id}`);
        console.log(`Incident Number: ${incident.incidentNumber}`);
        console.log(`Risk Score: ${incident.riskScore}`);
        console.log(`Risk Level: ${incident.riskLevel}`);


        // 7. Verify alert linking
        const linkedAlerts = await SecurityAlert.countDocuments({
            incidentId: incident._id
        });

        console.log(`Linked alerts: ${linkedAlerts}`);
        console.log(`Incident alert references: ${incident.alertIds.length}`);

        if (linkedAlerts !== incident.alertIds.length) {
            throw new Error(
                "Alert-to-incident linking mismatch. Check existing alert links."
            );
        }

        console.log("PASS: Alert linking verified");


        // 8. Verify incident timeline
        if (!incident.timeline || incident.timeline.length === 0) {
            throw new Error("Incident timeline is empty");
        }

        console.log(
            `PASS: Timeline contains ${incident.timeline.length} entries`
        );


        // 9. Verify duplicate execution
        const secondResult = await runSecurityInvestigation(
            events,
            userProfile
        );

        if (!secondResult.success) {
            throw new Error("Second investigation execution failed");
        }

        console.log("PASS: Second investigation executed");


        // 10. Verify duplicate incident handling
        const duplicateIncidentCount = await Incident.countDocuments({
            userId: user._id,
            status: { $in: ["OPEN", "INVESTIGATING"] }
        });

        console.log(
            `Active incidents for user: ${duplicateIncidentCount}`
        );

        console.log(
            `First incident ID: ${incident._id}`
        );

        console.log(
            `Second incident ID: ${secondResult.incident?._id ?? "None"}`
        );

        if (
            secondResult.incident &&
            secondResult.incident._id.toString() !== incident._id.toString()
        ) {
            throw new Error(
                "Duplicate investigation created a different incident"
            );
        }

        console.log("PASS: Duplicate incident handling verified");


        console.log("\n========== ALL INTEGRATION CHECKS PASSED ==========\n");

    } catch (error) {
        console.error(
            "\nINTEGRATION TEST FAILED:",
            error.message
        );

        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};


runTest();