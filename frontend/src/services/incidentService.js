import api from "./api";

// ===============================
// SECURITY ALERTS
// ===============================

export const getSecurityAlerts = async (params = {}) => {
    const response = await api.get("/investigations/alerts", {
        params
    });

    return response.data;
};

export const getSecurityAlertById = async (id) => {
    const response = await api.get(`/investigations/alerts/${id}`);

    return response.data;
};

export const acknowledgeSecurityAlert = async (id) => {
    const response = await api.patch(
        `/investigations/alerts/${id}/acknowledge`
    );

    return response.data;
};

// ===============================
// INCIDENTS
// ===============================

export const getIncidents = async (params = {}) => {
    const response = await api.get("/investigations/incidents", {
        params
    });

    return response.data;
};

export const getIncidentById = async (id) => {
    const response = await api.get(`/investigations/incidents/${id}`);

    return response.data;
};

export const updateIncidentStatus = async (id, status) => {
    const response = await api.patch(
        `/investigations/incidents/${id}/status`,
        { status }
    );

    return response.data;
};

export const addIncidentNote = async (id, note) => {
    const response = await api.post(
        `/investigations/incidents/${id}/notes`,
        { note }
    );

    return response.data;
};

export const simulateIncidentResponse = async (id) => {
    const response = await api.post(
        `/investigations/incidents/${id}/simulate-response`
    );

    return response.data;
};