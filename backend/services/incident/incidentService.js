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
    if (!current) return incoming;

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
        now.getTime() - CORRELATION_WINDOW_MINUTES * 60 * 1000
    );

    // Collect incoming alert IDs.
    const incomingAlertIds = [
        ...new Set(
            alerts.map(alert => alert._id.toString())
        )
    ];

    // First, find an active incident already associated
    // with one or more incoming alerts.
    let incident = await Incident.findOne({
        userId,
        status: { $in: ["OPEN", "INVESTIGATING"] },
        alertIds: { $in: incomingAlertIds }
    }).sort({ lastUpdatedAt: -1 });

    // If no associated incident exists, use the
    // 30-minute correlation window.
    if (!incident) {
        incident = await Incident.findOne({
            userId,
            status: { $in: ["OPEN", "INVESTIGATING"] },
            lastUpdatedAt: { $gte: correlationStart }
        }).sort({ lastUpdatedAt: -1 });
    }

    const isNewIncident = !incident;

    // Create a new incident when required.
    if (!incident) {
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

            timeline: [
                {
                    actionType: "INCIDENT_CREATED",
                    description: "A new security incident was created.",
                    timestamp: now
                }
            ]
        });
    }

    // Identify alerts not already present in this incident.
    const existingAlertIds = new Set(
        incident.alertIds.map(id => id.toString())
    );

    const newAlerts = alerts.filter(
        alert => !existingAlertIds.has(alert._id.toString())
    );

    // Add all incoming alert IDs without duplicates.
    incident.alertIds = [
        ...new Set([
            ...incident.alertIds.map(id => id.toString()),
            ...incomingAlertIds
        ])
    ];

    // Collect event IDs from incoming alerts.
    const incomingEventIds = alerts.flatMap(
        alert => alert.eventIds ?? []
    );

    incident.eventIds = [
        ...new Set([
            ...incident.eventIds.map(id => id.toString()),
            ...incomingEventIds.map(id => id.toString())
        ])
    ];

    // Update threat categories.
    incident.threatCategories = [
        ...new Set([
            ...incident.threatCategories,
            ...alerts.map(alert => alert.category)
        ])
    ];

    // Add timeline entries only for newly linked alerts.
    for (const alert of newAlerts) {
        incident.severity = getHighestSeverity(
            incident.severity,
            alert.severity
        );

        incident.timeline.push({
            actionType: "ALERT_LINKED",

            description:
                `${alert.ruleName} linked to this incident.`,

            metadata: {
                alertId: alert._id,
                ruleId: alert.ruleId
            },

            timestamp: now
        });
    }

    // Refresh risk assessment.
    incident.riskScore = riskAssessment.riskScore;
    incident.riskLevel = riskAssessment.riskLevel;

    incident.severity = getHighestSeverity(
        incident.severity,
        riskAssessment.riskLevel
    );

    incident.recommendedActions =
        riskAssessment.recommendations ?? [];

    incident.lastUpdatedAt = now;

    await incident.save();

    // IMPORTANT:
    // Synchronize every incoming alert with the selected incident.
    // Do not restrict this update to alerts whose incidentId is null.
    await SecurityAlert.updateMany(
        {
            _id: { $in: incomingAlertIds },
            userId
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
        linkedAlerts: incomingAlertIds.length
    };
};