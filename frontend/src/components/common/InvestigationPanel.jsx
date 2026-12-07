import { useEffect, useState } from "react";

import {
    getSecurityAlerts,
    acknowledgeSecurityAlert,
    getIncidents,
    getIncidentById,
    updateIncidentStatus,
    addIncidentNote,
    simulateIncidentResponse
} from "../../services/incidentService";

const severityStyles = {
    LOW: "bg-green-500/15 text-green-400",
    MEDIUM: "bg-yellow-500/15 text-yellow-400",
    HIGH: "bg-orange-500/15 text-orange-400",
    CRITICAL: "bg-red-500/15 text-red-400"
};

const inputStyle =
    "rounded-lg border border-slate-700 bg-slate-800 p-3 text-white outline-none focus:border-blue-500";

const InvestigationPanel = () => {
    const [activeTab, setActiveTab] = useState("alerts");

    const [alerts, setAlerts] = useState([]);
    const [incidents, setIncidents] = useState([]);

    const [selectedIncident, setSelectedIncident] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [note, setNote] = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    const fetchAlerts = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getSecurityAlerts({ limit: 50 });

            setAlerts(result.alerts || []);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load security alerts."
            );
        } finally {
            setLoading(false);
        }
    };

    const fetchIncidents = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getIncidents({ limit: 50 });

            setIncidents(result.incidents || []);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load incidents."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === "alerts") {
            fetchAlerts();
        } else {
            fetchIncidents();
        }
    }, [activeTab]);

    const handleAcknowledge = async (id) => {
        try {
            await acknowledgeSecurityAlert(id);
            await fetchAlerts();
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to acknowledge alert."
            );
        }
    };

    const openIncident = async (id) => {
        try {
            setLoading(true);

            const result = await getIncidentById(id);

            setSelectedIncident(result.incident);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load incident details."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (status) => {
        try {
            setActionLoading(true);

            await updateIncidentStatus(selectedIncident._id, status);

            await openIncident(selectedIncident._id);
            await fetchIncidents();
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to update incident."
            );
        } finally {
            setActionLoading(false);
        }
    };

    const handleAddNote = async () => {
        if (!note.trim()) return;

        try {
            setActionLoading(true);

            await addIncidentNote(selectedIncident._id, note);

            setNote("");

            await openIncident(selectedIncident._id);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to add investigation note."
            );
        } finally {
            setActionLoading(false);
        }
    };

    const handleSimulateResponse = async () => {
        const confirmed = window.confirm(
            "Execute simulated security response? No real account or network action will occur."
        );

        if (!confirmed) return;

        try {
            setActionLoading(true);

            await simulateIncidentResponse(selectedIncident._id);

            await openIncident(selectedIncident._id);
            await fetchIncidents();
        } catch (err) {
            setError(
                err.response?.data?.message || "Simulation failed."
            );
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <section className="mt-10">

            <div className="mb-6">
                <h2 className="text-2xl font-bold">
                    Security Investigations
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                    Review security alerts and investigate suspicious incidents.
                </p>
            </div>

            {/* Tabs */}

            <div className="mb-6 flex gap-3">

                <button
                    onClick={() => {
                        setSelectedIncident(null);
                        setActiveTab("alerts");
                    }}
                    className={`rounded-lg px-5 py-3 text-sm font-semibold ${
                        activeTab === "alerts"
                            ? "bg-blue-600"
                            : "border border-slate-700 bg-slate-900"
                    }`}
                >
                    Security Alerts ({alerts.length})
                </button>

                <button
                    onClick={() => {
                        setSelectedIncident(null);
                        setActiveTab("incidents");
                    }}
                    className={`rounded-lg px-5 py-3 text-sm font-semibold ${
                        activeTab === "incidents"
                            ? "bg-blue-600"
                            : "border border-slate-700 bg-slate-900"
                    }`}
                >
                    Incidents ({incidents.length})
                </button>

            </div>

            {error && (
                <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                    {error}
                </div>
            )}

            {loading && (
                <p className="py-8 text-center text-slate-400">
                    Loading investigation data...
                </p>
            )}

            {/* ALERTS */}

            {!loading && activeTab === "alerts" && (

                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">

                    {alerts.length === 0 ? (
                        <p className="p-8 text-center text-slate-400">
                            No security alerts found.
                        </p>
                    ) : (

                        <table className="w-full text-left text-sm">

                            <thead className="border-b border-slate-800 bg-slate-800/50 text-slate-400">
                                <tr>
                                    <th className="p-4">User</th>
                                    <th className="p-4">Detection</th>
                                    <th className="p-4">Severity</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Detected At</th>
                                    <th className="p-4">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {alerts.map((alert) => (

                                    <tr
                                        key={alert._id}
                                        className="border-b border-slate-800 last:border-0"
                                    >

                                        <td className="p-4">
                                            {alert.userId?.name || "Unknown"}
                                        </td>

                                        <td className="p-4">
                                            {alert.ruleName || alert.title || alert.ruleId || "Security Detection"}
                                        </td>

                                        <td className="p-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                severityStyles[alert.severity] || severityStyles.LOW
                                            }`}>
                                                {alert.severity || "LOW"}
                                            </span>
                                        </td>

                                        <td className="p-4">
                                            {alert.status}
                                        </td>

                                        <td className="p-4 text-slate-400">
                                            {alert.detectedAt
                                                ? new Date(alert.detectedAt).toLocaleString()
                                                : "N/A"}
                                        </td>

                                        <td className="p-4">
                                            {alert.status === "OPEN" && (
                                                <button
                                                    onClick={() => handleAcknowledge(alert._id)}
                                                    className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold hover:bg-blue-500"
                                                >
                                                    Acknowledge
                                                </button>
                                            )}
                                        </td>

                                    </tr>

                                ))}
                            </tbody>

                        </table>
                    )}

                </div>
            )}

            {/* INCIDENTS */}

            {!loading && activeTab === "incidents" && (

                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">

                    {incidents.length === 0 ? (
                        <p className="p-8 text-center text-slate-400">
                            No incidents found.
                        </p>
                    ) : (

                        <table className="w-full text-left text-sm">

                            <thead className="border-b border-slate-800 bg-slate-800/50 text-slate-400">
                                <tr>
                                    <th className="p-4">Incident ID</th>
                                    <th className="p-4">User</th>
                                    <th className="p-4">Risk Score</th>
                                    <th className="p-4">Severity</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {incidents.map((incident) => (

                                    <tr
                                        key={incident._id}
                                        className="border-b border-slate-800 last:border-0"
                                    >

                                        <td className="p-4 font-medium">
                                            {incident.incidentNumber || incident._id}
                                        </td>

                                        <td className="p-4">
                                            {incident.userId?.name || "Unknown"}
                                        </td>

                                        <td className="p-4">
                                            {incident.riskScore ?? "N/A"}
                                        </td>

                                        <td className="p-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                severityStyles[incident.severity || incident.riskLevel] || severityStyles.LOW
                                            }`}>
                                                {incident.severity || incident.riskLevel || "N/A"}
                                            </span>
                                        </td>

                                        <td className="p-4">
                                            {incident.status}
                                        </td>

                                        <td className="p-4">
                                            <button
                                                onClick={() => openIncident(incident._id)}
                                                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold hover:bg-blue-500"
                                            >
                                                Investigate
                                            </button>
                                        </td>

                                    </tr>

                                ))}
                            </tbody>

                        </table>
                    )}

                </div>
            )}

            {/* INCIDENT DETAILS */}

            {selectedIncident && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">

                    <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-6">

                        <div className="mb-6 flex items-center justify-between">

                            <div>
                                <h2 className="text-2xl font-bold">
                                    Incident Investigation
                                </h2>

                                <p className="mt-1 text-sm text-slate-400">
                                    {selectedIncident.incidentNumber}
                                </p>
                            </div>

                            <button
                                onClick={() => setSelectedIncident(null)}
                                className="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800"
                            >
                                ✕
                            </button>

                        </div>

                        {/* Risk Summary */}

                        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

                            <div className="rounded-lg border border-slate-800 bg-slate-800/50 p-4">
                                <p className="text-sm text-slate-400">Risk Score</p>
                                <p className="mt-2 text-3xl font-bold">
                                    {selectedIncident.riskScore ?? "N/A"}
                                </p>
                            </div>

                            <div className="rounded-lg border border-slate-800 bg-slate-800/50 p-4">
                                <p className="text-sm text-slate-400">Risk Level</p>
                                <p className="mt-2 text-xl font-bold">
                                    {selectedIncident.severity || selectedIncident.riskLevel || "N/A"}
                                </p>
                            </div>

                            <div className="rounded-lg border border-slate-800 bg-slate-800/50 p-4">
                                <p className="text-sm text-slate-400">Status</p>
                                <p className="mt-2 text-xl font-bold">
                                    {selectedIncident.status}
                                </p>
                            </div>

                        </div>

                        {/* User Details */}

                        <div className="mb-6 rounded-lg border border-slate-800 p-4">

                            <h3 className="mb-3 font-semibold">
                                Affected User
                            </h3>

                            <p className="text-sm text-slate-300">
                                Name: {selectedIncident.userId?.name || "Unknown"}
                            </p>

                            <p className="mt-1 text-sm text-slate-300">
                                Email: {selectedIncident.userId?.email || "N/A"}
                            </p>

                        </div>

                        {/* Recommendations */}

                        {selectedIncident.recommendations?.length > 0 && (

                            <div className="mb-6 rounded-lg border border-slate-800 p-4">

                                <h3 className="mb-3 font-semibold">
                                    Security Recommendations
                                </h3>

                                {selectedIncident.recommendations.map((item, index) => (
                                    <p key={index} className="mb-2 text-sm text-slate-300">
                                        • {typeof item === "string"
                                            ? item
                                            : item.description || JSON.stringify(item)}
                                    </p>
                                ))}

                            </div>
                        )}

                        {/* Timeline */}

                        <div className="mb-6">

                            <h3 className="mb-4 font-semibold">
                                Investigation Timeline
                            </h3>

                            <div className="space-y-3">

                                {selectedIncident.timeline?.map((entry, index) => (

                                    <div
                                        key={entry._id || index}
                                        className="rounded-lg border border-slate-800 bg-slate-800/40 p-4"
                                    >

                                        <p className="font-medium">
                                            {entry.actionType?.replaceAll("_", " ")}
                                        </p>

                                        <p className="mt-1 text-sm text-slate-300">
                                            {entry.description}
                                        </p>

                                        <p className="mt-2 text-xs text-slate-500">
                                            {entry.timestamp
                                                ? new Date(entry.timestamp).toLocaleString()
                                                : "N/A"}
                                        </p>

                                    </div>

                                ))}

                                {(!selectedIncident.timeline ||
                                    selectedIncident.timeline.length === 0) && (
                                    <p className="text-sm text-slate-400">
                                        No timeline entries available.
                                    </p>
                                )}

                            </div>

                        </div>

                        {/* Add Note */}

                        <div className="mb-6">

                            <h3 className="mb-3 font-semibold">
                                Add Investigation Note
                            </h3>

                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                maxLength={2000}
                                rows={3}
                                placeholder="Write an investigation note..."
                                className={`w-full ${inputStyle}`}
                            />

                            <button
                                onClick={handleAddNote}
                                disabled={actionLoading || !note.trim()}
                                className="mt-3 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold disabled:opacity-50"
                            >
                                Add Note
                            </button>

                        </div>

                        {/* Actions */}

                        <div className="border-t border-slate-800 pt-5">

                            <h3 className="mb-3 font-semibold">
                                Incident Actions
                            </h3>

                            <div className="flex flex-wrap gap-3">

                                <select
                                    value={selectedIncident.status}
                                    onChange={(e) => handleStatusUpdate(e.target.value)}
                                    disabled={actionLoading}
                                    className={inputStyle}
                                >
                                    {[
                                        "OPEN",
                                        "INVESTIGATING",
                                        "RESOLVED",
                                        "FALSE_POSITIVE"
                                    ].map((status) => (
                                        <option key={status} value={status}>
                                            {status.replaceAll("_", " ")}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    onClick={handleSimulateResponse}
                                    disabled={
                                        actionLoading ||
                                        ["RESOLVED", "FALSE_POSITIVE"].includes(selectedIncident.status)
                                    }
                                    className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold hover:bg-orange-500 disabled:opacity-40"
                                >
                                    Simulate Response
                                </button>

                            </div>

                            <p className="mt-3 text-xs text-slate-500">
                                Simulated response performs no real account, session, or network action.
                            </p>

                        </div>

                    </div>

                </div>
            )}

        </section>
    );
};

export default InvestigationPanel;