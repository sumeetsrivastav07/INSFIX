import {
    detectOffHoursLogin,
    detectUnusualEventFrequency
} from "./services/detection/timeRules.js";

const userProfile = {
    userId: "USER_001",
    usualLoginHour: 9,
    usualLogoutHour: 18
};

const createLoginEvent = (hour, minute = 0) => ({
    _id: `LOGIN_${hour}_${minute}`,
    userId: "USER_001",
    eventType: "LOGIN",
    timestamp: new Date(
        `2026-12-06T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:30`
    )
});

const createFrequencyEvents = (count) =>
    Array.from({ length: count }, (_, index) => ({
        _id: `EVENT_${index + 1}`,
        userId: "USER_001",
        eventType: "FILE_ACCESS",
        timestamp: new Date(
            Date.UTC(2026, 11, 6, 4, 30, index * 10)
        )
    }));

console.log("\n--- OFF-HOURS LOGIN TESTS ---");

const normalLogin = detectOffHoursLogin(
    createLoginEvent(10, 30),
    userProfile
);

console.log("Normal login:", normalLogin.triggered);

const suspiciousLogin = detectOffHoursLogin(
    createLoginEvent(2, 15),
    userProfile
);

console.log("Off-hours login:", suspiciousLogin.triggered);

console.log("\n--- EVENT FREQUENCY TESTS ---");

const normalFrequency = detectUnusualEventFrequency(
    createFrequencyEvents(10),
    { windowMinutes: 5, maxEvents: 20 }
);

console.log("Normal frequency:", normalFrequency.triggered);

const suspiciousFrequency = detectUnusualEventFrequency(
    createFrequencyEvents(25),
    { windowMinutes: 5, maxEvents: 20 }
);

console.log("Excessive frequency:", suspiciousFrequency.triggered);

console.log("\n--- DETECTION EVIDENCE ---");

console.log("Off-hours evidence:", suspiciousLogin.evidence);
console.log("Frequency evidence:", suspiciousFrequency.evidence);

console.log("\n--- BOUNDARY TESTS ---");

// Exactly 20 events: should NOT trigger
const exactThreshold = detectUnusualEventFrequency(
    createFrequencyEvents(20),
    { windowMinutes: 5, maxEvents: 20 }
);

console.log("Exactly 20 events:", exactThreshold.triggered);

// 21 events: should trigger
const aboveThreshold = detectUnusualEventFrequency(
    createFrequencyEvents(21),
    { windowMinutes: 5, maxEvents: 20 }
);

console.log("21 events:", aboveThreshold.triggered);

// Empty event list: should NOT trigger
const emptyEvents = detectUnusualEventFrequency([]);

console.log("Empty events:", emptyEvents.triggered);