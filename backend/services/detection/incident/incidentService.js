import crypto from "node:crypto";

import Incident from "../../models/Incident.js";
import SecurityAlert from "../../models/SecurityAlert.js";


const CORRELATION_WINDOW_MINUTES = 30;


const SEVERITY_RANK = {
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3,
    CRITICAL: 4
};


const generateIncidentNumber = () => {

    const date = new Date()
        .toISOString()
        .slice(0, 10)
        .replaceAll("-", "");

    const uniqueId = crypto
        .randomBytes(4)
        .toString("hex")
        .toUpperCase();

    return `INS-${date}-${uniqueId}`;
};


const getHighestSeverity = (current, incoming) => {

    return SEVERITY_RANK[incoming] > SEVERITY_RANK[current]
        ? incoming
        : current;
};


export const createOrUpdateIncident = async (
    userId,
    alerts,
    riskAssessment
) => {

    if (!userId) {
        throw new Error("User ID is required");
    }

    if (!Array.isArray(alerts) || alerts.length === 0) {
        throw new Error("At least one alert is required");
    }

    if (!riskAssessment) {
        throw new Error("Risk assessment is required");
    }

    const now = new Date();

    const correlationStart = new Date(
        now.getTime() -
        CORRELATION_WINDOW_MINUTES * 60 * 1000
    );

    // Find an existing active incident for this user.
    let incident = await Incident.findOne({
        userId,
        status: { $in: ["OPEN", "INVESTIGATING"] },
        lastUpdatedAt: { $gte: correlationStart }
    }).sort({ lastUpdatedAt: -1 });

    const isNewIncident = !incident;

    if (isNewIncident) {

        incident = new Incident({

            incidentNumber: generateIncidentNumber(),

            title: "Security Threat Detected",

            description:
                "Multiple suspicious security signals require investigation.",

            userId,

            alertIds: [],

            eventIds: [],

            threatCategories: [],

            severity: riskAssessment.riskLevel,

            riskScore: riskAssessment.riskScore,

            riskLevel: riskAssessment.riskLevel,

            recommendedActions:
                riskAssessment.recommendations ?? [],

            status: "OPEN",

            responseStatus: "NOT_STARTED",

            firstDetectedAt: now,

            lastUpdatedAt: now,

            timeline: [{
                actionType: "INCIDENT_CREATED",
                description: "A new security incident was created.",
                timestamp: now
            }]

        });
    }

    const existingAlertIds = new Set(
        incident.alertIds.map(id => id.toString())
    );

    const newAlerts = alerts.filter(
        alert => !existingAlertIds.has(alert._id.toString())
    );

    const newAlertIds = newAlerts.map(alert => alert._id);

    const newEventIds = newAlerts.flatMap(
        alert => alert.eventIds ?? []
    );

    incident.alertIds.push(...newAlertIds);

    incident.eventIds = [
        ...new Set([
            ...incident.eventIds.map(id => id.toString()),
            ...newEventIds.map(id => id.toString())
        ])
    ];

    incident.threatCategories = [
        ...new Set([
            ...incident.threatCategories,
            ...newAlerts.map(alert => alert.category)
        ])
    ];

    for (const alert of newAlerts) {

        incident.severity = getHighestSeverity(
            incident.severity,
            alert.severity
        );

        incident.timeline.push({
            actionType: "ALERT_LINKED",
            description: `${alert.ruleName} linked to this incident.`,
            metadata: {
                alertId: alert._id,
                ruleId: alert.ruleId
            },
            timestamp: now
        });
    }

    // Keep the latest overall risk assessment.
    incident.riskScore = riskAssessment.riskScore;

    incident.riskLevel = riskAssessment.riskLevel;

    incident.recommendedActions =
        riskAssessment.recommendations ?? [];

    incident.lastUpdatedAt = now;

    await incident.save();

    // Associate the alerts with this incident.
    await SecurityAlert.updateMany(
        {
            _id: { $in: newAlertIds },
            incidentId: null
        },
        {
            $set: {
                incidentId: incident._id
            }
        }
    );

    return {
        incident,
        isNewIncident,
        linkedAlerts: newAlerts.length
    };
};