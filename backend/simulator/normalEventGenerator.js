import "dotenv/config";
import normalUsers from "./data/normalUsers.js";

const API_URL =
    process.env.SIMULATOR_API_URL || "http://localhost:5000/api/events";

const ADMIN_TOKEN = process.env.SIMULATOR_ADMIN_TOKEN;

if (!ADMIN_TOKEN) {
    throw new Error("SIMULATOR_ADMIN_TOKEN is missing from .env");
}

const randomBetween = (min, max) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

const randomItem = (items) =>
    items[randomBetween(0, items.length - 1)];

const getTodayAtHour = (hour, minute = 0) => {
    const date = new Date();
    date.setHours(hour, minute, 0, 0);
    return date;
};

const createEvent = async (user, eventData) => {
    const payload = {
        userId: user.userId,
        ipAddress: user.ipAddress,
        deviceId: user.deviceId,
        userAgent: user.userAgent,
        location: user.location,
        source: "SIMULATOR",
        status: "SUCCESS",
        severity: "LOW",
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
            `Event failed for ${user.name}: ${JSON.stringify(result)}`
        );
    }

    console.log(
        `Created: ${payload.eventType} | Severity: ${payload.severity} | User: ${user.name}`
    );
};

const generateNormalActivity = async (user) => {
    const loginHour = randomBetween(
        user.usualLoginHour - 1,
        user.usualLoginHour + 1
    );

    const logoutHour = randomBetween(
        user.usualLogoutHour - 1,
        user.usualLogoutHour + 1
    );

    const loginTime = getTodayAtHour(
        loginHour,
        randomBetween(0, 59)
    );

    const logoutTime = getTodayAtHour(
        logoutHour,
        randomBetween(0, 59)
    );

    // 1. Normal login
    await createEvent(user, {
        eventType: "LOGIN",
        category: "AUTHENTICATION",
        timestamp: loginTime,
        action: "Successful login"
    });

    // 2. Normal file access
    const fileNames = [
        "project_report.docx",
        "monthly_sales.xlsx",
        "meeting_notes.pdf",
        "employee_guidelines.pdf"
    ];

    await createEvent(user, {
        eventType: "FILE_ACCESS",
        category: "DATA_ACCESS",
        timestamp: new Date(loginTime.getTime() + 60 * 60 * 1000),
        action: "Read file",
        resource: randomItem(fileNames),
        resourceDetails: {
            resourceType: "FILE",
            sensitivity: "INTERNAL",
            accessMode: "READ"
        }
    });

    // 3. Normal file download
    await createEvent(user, {
        eventType: "FILE_DOWNLOAD",
        category: "DATA_ACCESS",
        timestamp: new Date(loginTime.getTime() + 2 * 60 * 60 * 1000),
        action: "Downloaded work document",
        resource: randomItem(fileNames),
        resourceDetails: {
            resourceType: "FILE",
            sensitivity: "INTERNAL",
            accessMode: "DOWNLOAD"
        },
        bytesTransferred: randomBetween(100_000, 2_000_000)
    });

    // 4. Normal outbound network activity
    await createEvent(user, {
        eventType: "NETWORK_ACTIVITY",
        category: "NETWORK",
        timestamp: new Date(loginTime.getTime() + 3 * 60 * 60 * 1000),
        action: "Normal outbound connection",
        bytesTransferred: randomBetween(50_000, 500_000),
        networkDetails: {
            direction: "OUTBOUND",
            destination: {
                hostname: "intranet.example",
                port: 443
            },
            protocol: "HTTPS",
            connectionStatus: "ESTABLISHED",
            durationMs: randomBetween(1000, 5000)
        }
    });

    // 5. Normal logout
    await createEvent(user, {
        eventType: "LOGOUT",
        category: "AUTHENTICATION",
        timestamp: logoutTime,
        action: "User logged out"
    });
};

const runGenerator = async () => {
    console.log("Starting normal activity simulation...\n");

    for (const user of normalUsers) {
        await generateNormalActivity(user);
    }

    console.log("\nNormal activity simulation completed.");
};

runGenerator().catch((error) => {
    console.error("Simulator Error:", error.message);
    process.exitCode = 1;
});
