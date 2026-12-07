import { useEffect, useState } from "react";
import { getSecurityEvents } from "../services/eventService";

import InvestigationPanel from "../components/common/InvestigationPanel";
const Dashboard = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedEvent, setSelectedEvent] = useState(null);

    const [filters, setFilters] = useState({
        eventType: "",
        category: "",
        severity: "",
        status: ""
    });

    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalEvents: 0
    });

    const fetchEvents = async (page = 1, activeFilters = filters) => {
        try {
            setLoading(true);
            setError("");

            const params = {
                page,
                limit: 10
            };

            Object.entries(activeFilters).forEach(([key, value]) => {
                if (value) params[key] = value;
            });

            const result = await getSecurityEvents(params);

            setEvents(result.data);
            setPagination(result.pagination);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load security events."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents(1);
    }, []);

    const handleFilterChange = (event) => {
        const { name, value } = event.target;

        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const applyFilters = () => {
        fetchEvents(1, filters);
    };

    const resetFilters = () => {
        const emptyFilters = {
            eventType: "",
            category: "",
            severity: "",
            status: ""
        };

        setFilters(emptyFilters);
        fetchEvents(1, emptyFilters);
    };

    const severityStyles = {
        LOW: "bg-green-500/15 text-green-400",
        MEDIUM: "bg-yellow-500/15 text-yellow-400",
        HIGH: "bg-orange-500/15 text-orange-400",
        CRITICAL: "bg-red-500/15 text-red-400"
    };

    const inputStyle =
        "rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white outline-none focus:border-blue-500";

    return (
        <div className="min-h-screen bg-slate-950 p-6 text-white">
            <div className="mx-auto max-w-7xl">

                {/* Dashboard Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold">
                        Security Events
                    </h1>

                    <p className="mt-2 text-slate-400">
                        Monitor and investigate security activity across users.
                    </p>
                </div>

                {/* Total Events */}
                <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-sm text-slate-400">
                        Total Security Events
                    </p>

                    <p className="mt-2 text-3xl font-bold">
                        {pagination.totalEvents}
                    </p>
                </div>

                {/* Event Filters */}
                <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <h2 className="mb-4 text-lg font-semibold">
                        Filter Security Events
                    </h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                        <select
                            name="eventType"
                            value={filters.eventType}
                            onChange={handleFilterChange}
                            className={inputStyle}
                        >
                            <option value="">All Event Types</option>

                            {[
                                "LOGIN",
                                "LOGOUT",
                                "FAILED_LOGIN",
                                "PASSWORD_CHANGE",
                                "FILE_ACCESS",
                                "FILE_DOWNLOAD",
                                "FILE_UPLOAD",
                                "API_ACCESS",
                                "NETWORK_ACTIVITY",
                                "DEVICE_ACTIVITY"
                            ].map((type) => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>

                        <select
                            name="category"
                            value={filters.category}
                            onChange={handleFilterChange}
                            className={inputStyle}
                        >
                            <option value="">All Categories</option>

                            {[
                                "AUTHENTICATION",
                                "DEVICE",
                                "LOCATION",
                                "DATA_ACCESS",
                                "NETWORK",
                                "SYSTEM"
                            ].map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>

                        <select
                            name="severity"
                            value={filters.severity}
                            onChange={handleFilterChange}
                            className={inputStyle}
                        >
                            <option value="">All Severities</option>

                            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((level) => (
                                <option key={level} value={level}>
                                    {level}
                                </option>
                            ))}
                        </select>

                        <select
                            name="status"
                            value={filters.status}
                            onChange={handleFilterChange}
                            className={inputStyle}
                        >
                            <option value="">All Statuses</option>

                            {["SUCCESS", "FAILURE", "BLOCKED"].map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>

                    </div>

                    <div className="mt-4 flex gap-3">
                        <button
                            onClick={applyFilters}
                            disabled={loading}
                            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
                        >
                            Apply Filters
                        </button>

                        <button
                            onClick={resetFilters}
                            disabled={loading}
                            className="rounded-lg border border-slate-700 px-5 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
                        >
                            Reset
                        </button>
                    </div>
                </div>

                {/* Events Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">

                    {loading ? (
                        <p className="p-8 text-center text-slate-400">
                            Loading security events...
                        </p>
                    ) : error ? (
                        <p className="p-8 text-center text-red-400">
                            {error}
                        </p>
                    ) : events.length === 0 ? (
                        <p className="p-8 text-center text-slate-400">
                            No security events found.
                        </p>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-800 bg-slate-800/50 text-slate-400">
                                <tr>
                                    <th className="p-4">User</th>
                                    <th className="p-4">Event Type</th>
                                    <th className="p-4">Category</th>
                                    <th className="p-4">Severity</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Timestamp</th>
                                </tr>
                            </thead>

                            <tbody>
                                {events.map((event) => (
                                    <tr
                                        key={event._id}
                                        onClick={() => setSelectedEvent(event)}
                                        className="cursor-pointer border-b border-slate-800 last:border-0 hover:bg-slate-800/60"
                                    >
                                        <td className="p-4">
                                            {event.userId?.name || "Unknown"}
                                        </td>

                                        <td className="p-4">
                                            {event.eventType}
                                        </td>

                                        <td className="p-4 text-slate-400">
                                            {event.category}
                                        </td>

                                        <td className="p-4">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                    severityStyles[event.severity] ||
                                                    severityStyles.LOW
                                                }`}
                                            >
                                                {event.severity || "LOW"}
                                            </span>
                                        </td>

                                        <td className="p-4">
                                            {event.status}
                                        </td>

                                        <td className="p-4 text-slate-400">
                                            {new Date(event.timestamp).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Event Details Modal */}
                {selectedEvent && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                        onClick={() => setSelectedEvent(null)}
                    >
                        <div
                            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-6"
                            onClick={(event) => event.stopPropagation()}
                        >

                            <div className="mb-6 flex items-center justify-between">
                                <h2 className="text-xl font-bold">
                                    Security Event Details
                                </h2>

                                <button
                                    onClick={() => setSelectedEvent(null)}
                                    className="rounded-lg px-3 py-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                {[
                                    ["Event ID", selectedEvent._id],
                                    ["User", selectedEvent.userId?.name],
                                    ["Email", selectedEvent.userId?.email],
                                    ["Event Type", selectedEvent.eventType],
                                    ["Category", selectedEvent.category],
                                    ["Severity", selectedEvent.severity || "LOW"],
                                    ["Status", selectedEvent.status],
                                    ["Source", selectedEvent.source],
                                    ["IP Address", selectedEvent.ipAddress],
                                    ["Device ID", selectedEvent.deviceId],
                                    ["User Agent", selectedEvent.userAgent],
                                    [
                                        "Timestamp",
                                        selectedEvent.timestamp
                                            ? new Date(selectedEvent.timestamp).toLocaleString()
                                            : "N/A"
                                    ],
                                    ["Action", selectedEvent.action],
                                    ["Resource", selectedEvent.resource],
                                    ["Bytes Transferred", selectedEvent.bytesTransferred]
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-lg border border-slate-800 bg-slate-800/40 p-3"
                                    >
                                        <p className="mb-1 text-xs text-slate-400">
                                            {label}
                                        </p>

                                        <p className="break-all text-sm font-medium">
                                            {value ?? "N/A"}
                                        </p>
                                    </div>
                                ))}

                            </div>

                            {/* Location Details */}
                            {selectedEvent.location && (
                                <div className="mt-5 rounded-lg border border-slate-800 p-4">
                                    <h3 className="mb-3 font-semibold">
                                        Location Details
                                    </h3>

                                    <p className="text-sm text-slate-300">
                                        Country: {selectedEvent.location.country || "N/A"}
                                    </p>

                                    <p className="text-sm text-slate-300">
                                        Region: {selectedEvent.location.region || "N/A"}
                                    </p>

                                    <p className="text-sm text-slate-300">
                                        City: {selectedEvent.location.city || "N/A"}
                                    </p>

                                    <p className="text-sm text-slate-300">
                                        Coordinates: {
                                            selectedEvent.location.latitude ?? "N/A"
                                        }, {
                                            selectedEvent.location.longitude ?? "N/A"
                                        }
                                    </p>
                                </div>
                            )}

                            {/* Resource Details */}
                            {selectedEvent.resourceDetails && (
                                <div className="mt-5 rounded-lg border border-slate-800 p-4">
                                    <h3 className="mb-3 font-semibold">
                                        Resource Details
                                    </h3>

                                    <pre className="overflow-x-auto text-sm text-slate-300">
                                        {JSON.stringify(
                                            selectedEvent.resourceDetails,
                                            null,
                                            2
                                        )}
                                    </pre>
                                </div>
                            )}

                            {/* Network Details */}
                            {selectedEvent.networkDetails && (
                                <div className="mt-5 rounded-lg border border-slate-800 p-4">
                                    <h3 className="mb-3 font-semibold">
                                        Network Details
                                    </h3>

                                    <pre className="overflow-x-auto text-sm text-slate-300">
                                        {JSON.stringify(
                                            selectedEvent.networkDetails,
                                            null,
                                            2
                                        )}
                                    </pre>
                                </div>
                            )}

                            <button
                                onClick={() => setSelectedEvent(null)}
                                className="mt-6 w-full rounded-lg bg-blue-600 py-3 font-semibold hover:bg-blue-500"
                            >
                                Close Details
                            </button>

                        </div>
                    </div>
                )}

                {/* Pagination */}
                <div className="mt-5 flex items-center justify-between">
                    <p className="text-sm text-slate-400">
                        Page {pagination.currentPage} of {pagination.totalPages}
                    </p>

                    <div className="flex gap-3">
                        <button
                            disabled={pagination.currentPage <= 1 || loading}
                            onClick={() => fetchEvents(pagination.currentPage - 1)}
                            className="rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <button
                            disabled={pagination.currentPage >= pagination.totalPages || loading}
                            onClick={() => fetchEvents(pagination.currentPage + 1)}
                            className="rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>

                {/* Security Alerts and Incident Investigations */}
                <div className="mt-10">
                    <InvestigationPanel />
                </div>

            </div>
        </div>
    );
};

export default Dashboard;