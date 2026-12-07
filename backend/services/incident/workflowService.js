import { analyzeUserActivity } from "../detection/orchestrator.js";

import {
    extractBehavioralFeatures
} from "../ml/featureEngineering.js";

import {
    predictBehavioralAnomaly
} from "../ml/mlPredictionService.js";

import {
    combineRiskAssessment
} from "../ml/combinedRiskService.js";

import {
    generateSecurityAlerts
} from "./alertService.js";

import {
    createOrUpdateIncident
} from "./incidentService.js";


export const runSecurityInvestigation = async (
    events,
    userProfile,
    options = {}
) => {

    // 1. Rule-based analysis
    const analysis = analyzeUserActivity(
        events,
        userProfile,
        options
    );

    // 2. Feature engineering
    const featureResult = extractBehavioralFeatures(
        events,
        userProfile
    );

    // 3. Python ML prediction
    const mlResult = await predictBehavioralAnomaly(
        featureResult.features
    );

    // 4. Combine risk assessments
    const riskAssessment = combineRiskAssessment(
        analysis.riskAssessment,
        mlResult
    );

    // 5. Prepare detections
    const triggeredDetections = [
        ...analysis.triggeredDetections
    ];

    // 6. Add ML anomaly as a security detection
    if (mlResult.available && mlResult.anomaly) {

        triggeredDetections.push({
            ruleId: "ML_BEHAVIORAL_ANOMALY",
            ruleName: "Isolation Forest Behavioral Anomaly",
            category: "BEHAVIORAL",
            severity: "HIGH",
            description:
                "Isolation Forest identified unusual user behavioral activity.",
            evidence: {
                anomalyScore: mlResult.anomalyScore,
                prediction: mlResult.prediction,
                features: featureResult.features
            },
            eventIds: events.map(event => event._id).filter(Boolean)
        });
    }

    // 7. No detections
    if (triggeredDetections.length === 0) {

        return {
            success: true,
            message: "No suspicious activity detected.",
            analysis,
            features: featureResult,
            mlAssessment: mlResult,
            riskAssessment,
            alerts: null,
            incident: null
        };
    }

    // 8. Generate security alerts
    const alertResult = await generateSecurityAlerts(
        {
            userId: analysis.userId,
            triggeredDetections
        },
        riskAssessment.recommendations
    );

    // 9. Create or update incident
    const incidentResult = await createOrUpdateIncident(
        analysis.userId,
        alertResult.alerts,
        riskAssessment
    );

    // 10. Final response
    return {
        success: true,
        message: "Hybrid security investigation completed.",

        analysis,

        features: featureResult,

        mlAssessment: mlResult,

        riskAssessment,

        alerts: {
            total: alertResult.totalAlerts,
            items: alertResult.alerts
        },

        incident: incidentResult.incident,

        incidentCreated: incidentResult.isNewIncident,

        linkedAlerts: incidentResult.linkedAlerts
    };
};