# INSFIX — Threat Model

## 1. Introduction

This document identifies the major security threats that INSFIX is designed to detect and the protective measures used by the system.

INSFIX focuses on identifying suspicious user behaviour through rule-based detection, behavioral analysis and machine learning.

## 2. Critical Assets

The following assets require protection:

- User authentication records
- Login and session activity
- Device and location information
- File access activity
- Network activity records
- Behavioral profiles
- Security alerts and risk assessments
- Administrative accounts

## 3. Potential Security Threats

### 3.1 Account Compromise
An unauthorized person may gain access to a legitimate user's account.

### 3.2 Brute Force Attempts
Repeated failed login attempts may indicate an attempt to guess user credentials.

### 3.3 Insider Threat
A legitimate user may perform unusual or unauthorized activities.

### 3.4 Suspicious File Access
A user may access an unusually large number of files or sensitive resources.

### 3.5 Abnormal Data Transfer
Unusually large or unexpected data transfers may indicate potential data exfiltration.

### 3.6 Unusual Login Behaviour
Logins from unfamiliar devices, locations or unusual hours may indicate suspicious activity.

## 4. Detection and Mitigation Approach

INSFIX uses the following mechanisms:

| Threat | Detection Approach |
|---|---|
| Account Compromise | Login behaviour analysis |
| Brute Force | Failed login threshold rules |
| Insider Threat | Behavioral anomaly detection |
| Suspicious File Access | File access pattern analysis |
| Abnormal Data Transfer | Data volume analysis |
| Unusual Login | Device, location and time analysis |

Additional protective measures include:

- JWT-based administrative authentication
- Password hashing
- API input validation
- Controlled access to administrative endpoints
- Secure environment variable management

## 5. System Limitations

- Behavioral detection may produce false positives.
- New users may have insufficient historical data for baseline creation.
- Detection accuracy depends on event quality and available features.
- Machine learning results require evaluation against suitable datasets.
- Automated response actions will remain simulated in this project.

## 6. Project Safety

INSFIX is developed strictly for defensive cybersecurity research.

Testing will use synthetic events, mock users and suitable public research datasets.

No unauthorized access, real credential theft or destructive security actions will be performed.