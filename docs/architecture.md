# INSFIX — System Architecture

## 1. Overview

INSFIX is an AI-based behavioral threat detection
system designed to identify suspicious user activity
through behavioral analysis, rule-based detection
and machine learning.

## 2. Architecture Components

### Frontend
- React.js
- Tailwind CSS
- Recharts

Responsibility:
Provides the administrative dashboard and
visualizes security events, alerts and risk assessments.

### Backend
- Node.js
- Express.js
- Mongoose
- JWT

Responsibility:
Handles REST APIs, authentication, security event
processing and application-level risk coordination.

### AI Service
- Python
- FastAPI
- Pandas
- NumPy
- Scikit-learn
- Isolation Forest
- SHAP

Responsibility:
Performs feature engineering, behavioral anomaly
detection and ML-based explanations.

### Database
- MongoDB

Responsibility:
Stores administrative users, security events,
behavioral profiles, alerts, incidents and risk assessments.

## 3. High-Level Architecture

```text
React Frontend
      |
      v
Node.js / Express Backend
      |
      +-----------> MongoDB
      |
      v
Python / FastAPI
      |
      v
Behavioral Analysis
      |
      v
Isolation Forest + SHAP
      |
      v
ML Analysis Results
      |
      v
Node.js Risk Assessment
      |
      v
MongoDB
      |
      v
React Dashboarddone