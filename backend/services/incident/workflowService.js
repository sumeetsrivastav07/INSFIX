import { analyzeUserActivity } from "../detection/orchestrator.js";

import { generateSecurityAlerts } from "./alertService.js";

import { createOrUpdateIncident } from "./incidentService.js";


export const runSecurityInvestigation = async (
    events,
    userProfile,
    options = {}
) => {

    // STEP 1: Analyze user activity
    const analysis = analyzeUserActivity(
        events,
        userProfile,
        options
    );

    const riskAssessment = analysis.riskAssessment;

    // STEP 2: Stop if no suspicious activity exists
    if (analysis.triggeredDetections.length === 0) {

        return {
            success: true,
            message: "No suspicious activity detected.",

            analysis,

            alerts: null,
            incident: null
        };
    }

    // STEP 3: Generate persistent security alerts
    const alertResult = await generateSecurityAlerts(
        {
            userId: analysis.userId,
            triggeredDetections: analysis.triggeredDetections
        },
        riskAssessment.recommendations
    );

    // STEP 4: Create or update incident
    const incidentResult = await createOrUpdateIncident(
        analysis.userId,
        alertResult.alerts,
        riskAssessment
    );

    // STEP 5: Return complete investigation result
    return {

        success: true,

        message: "Security investigation completed.",

        analysis,

        alerts: {
            total: alertResult.totalAlerts,
            items: alertResult.alerts
        },

        incident: incidentResult.incident,

        incidentCreated: incidentResult.isNewIncident,

        linkedAlerts: incidentResult.linkedAlerts
    };
};