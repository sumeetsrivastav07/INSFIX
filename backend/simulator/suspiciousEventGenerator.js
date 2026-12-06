import "dotenv/config";
import normalUsers from "./data/normalUsers.js";

const API_URL =
    process.env.SIMULATOR_API_URL || "http://localhost:5000/api/events";

const ADMIN_TOKEN = process.env.SIMULATOR_ADMIN_TOKEN;

if (!ADMIN_TOKEN) {
    throw new Error("SIMULATOR_ADMIN_TOKEN is missing from .env");
}

const user = normalUsers[0];

const getTodayAtHour = (hour, minute = 0) => {
    const date = new Date();
    date.setHours(hour, minute, 0, 0);
    return date;
};

const createEvent = async (eventData, label) => {
    const payload = {
        userId: user.userId,
        ipAddress: user.ipAddress,
        deviceId: user.deviceId,
        userAgent: user.userAgent,
        location: user.location,
        source: "SIMULATOR",
        ...eventData
    };

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${ADMIN_TOKEN}`
        },
        body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            `${label} failed: ${JSON.stringify(result)}`
        );
    }

    console.log(
        `Created: ${label} | Severity: ${payload.severity} | User: ${user.name}`
    );
};

// 1. Brute-force simulation
const generateBruteForce = async () => {
    const startTime = getTodayAtHour(2, 0);

    for (let i = 0; i < 5; i++) {
        await createEvent(
            {
                eventType: "FAILED_LOGIN",
                category: "AUTHENTICATION",
                severity: "MEDIUM",
                timestamp: new Date(startTime.getTime() + i * 60 * 1000),
                status: "FAILURE",
                action: "Failed login attempt"
            },
            `Brute-force attempt ${i + 1}`
        );
    }
};

// 2. Unusual login time
const generateUnusualLogin = async () => {
    await createEvent(
        {
            eventType: "LOGIN",
            category: "AUTHENTICATION",
            severity: "HIGH",
            timestamp: getTodayAtHour(2, 15),
            status: "SUCCESS",
            action: "Login during unusual hours"
        },
        "Unusual login time"
    );
};

// 3. Login from a new device
const generateNewDeviceLogin = async () => {
    await createEvent(
        {
            eventType: "LOGIN",
            category: "AUTHENTICATION",
            severity: "MEDIUM",
            timestamp: getTodayAtHour(2, 20),
            deviceId: "UNKNOWN-DEVICE-999",
            userAgent: "Unknown Browser / Unknown OS",
            status: "SUCCESS",
            action: "Login from an unrecognized device"
        },
        "New device login"
    );
};

// 4. Access to a restricted resource
const generateAbnormalFileAccess = async () => {
    await createEvent(
        {
            eventType: "FILE_ACCESS",
            category: "DATA_ACCESS",
            severity: "HIGH",
            timestamp: getTodayAtHour(2, 30),
            action: "Accessed restricted financial records",
            resource: "restricted_financial_records.db",
            resourceDetails: {
                resourceType: "DATABASE",
                sensitivity: "RESTRICTED",
                accessMode: "READ"
            }
        },
        "Restricted resource access"
    );
};

// 5. Large outbound data transfer
const generateLargeDataTransfer = async () => {
    await createEvent(
        {
            eventType: "NETWORK_ACTIVITY",
            category: "NETWORK",
            severity: "CRITICAL",
            timestamp: getTodayAtHour(2, 45),
            action: "Unusually large outbound data transfer",
            bytesTransferred: 500_000_000,
            networkDetails: {
                direction: "OUTBOUND",
                destination: {
                    ipAddress: "203.0.113.25",
                    hostname: "external.example",
                    port: 443
                },
                protocol: "HTTPS",
                connectionStatus: "ESTABLISHED",
                durationMs: 120000
            }
        },
        "Large outbound data transfer"
    );
};

const runGenerator = async () => {
    console.log("Starting suspicious activity simulation...\n");

    await generateBruteForce();
    await generateUnusualLogin();
    await generateNewDeviceLogin();
    await generateAbnormalFileAccess();
    await generateLargeDataTransfer();

    console.log("\nSuspicious activity simulation completed.");
};

runGenerator().catch((error) => {
    console.error("Simulator Error:", error.message);
    process.exitCode = 1;
});
