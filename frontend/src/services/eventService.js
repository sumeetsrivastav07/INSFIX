import api from "./api";

export const getSecurityEvents = async (params = {}) => {
    const response = await api.get("/events", {
        params
    });

    return response.data;
};