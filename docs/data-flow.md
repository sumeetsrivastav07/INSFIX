# INSFIX — Data Flow Documentation

## 1. Introduction

This document describes how security event data
moves through the INSFIX system.

## 2. Data Flow Process

### Step 1 — Event Generation

Synthetic security events are generated to simulate
normal and suspicious user activities.

Examples:
- Login attempts
- Device changes
- Location changes
- File access
- Network activity

### Step 2 — Backend Processing

The Node.js and Express backend receives security
events through REST APIs.

It validates and processes incoming event data.

### Step 3 — Database Storage

Validated security events are stored in MongoDB.

Historical user activity is also maintained
for behavioral analysis.

### Step 4 — AI Analysis

The Python FastAPI service receives relevant
behavioral features from the backend.

It performs:
- Feature extraction
- Behavioral anomaly detection
- Isolation Forest analysis
- ML-based explanation

### Step 5 — Risk Assessment

The backend combines:
- Rule-based detection results
- Behavioral deviations
- ML anomaly results

It generates an overall risk assessment.

### Step 6 — Result Storage

Risk assessments, alerts and related information
are stored in MongoDB.

### Step 7 — Dashboard Visualization

The React dashboard retrieves processed information
through backend REST APIs.

Administrators can view:
- Security events
- Suspicious activities
- Risk scores
- Explanations
- Recommended actions

## 3. Data Flow Principles

1. Frontend communicates with the backend.
2. Backend manages database operations.
3. Backend communicates with the Python AI service.
4. AI service performs ML-related operations.
5. Risk assessment is coordinated by the backend.
6. Administrators receive results through the dashboard.

## 4. Security Considerations

- Validate incoming event data.
- Protect administrative APIs.
- Never expose database credentials.
- Keep service communication controlled.
- Use synthetic data for controlled testing.