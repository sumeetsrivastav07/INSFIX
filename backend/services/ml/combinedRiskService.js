const getRiskLevel = (score) => {
    if (score >= 80) return "CRITICAL";
    if (score >= 60) return "HIGH";
    if (score >= 30) return "MEDIUM";
    return "LOW";
};

export const combineRiskAssessment = (
    riskAssessment,
    mlResult
) => {
    const combined = {
        ...riskAssessment,
        mlAssessment: mlResult
    };

    // Rule-based score remains unchanged if ML is unavailable.
    if (!mlResult?.available) {
        return combined;
    }

    // Add an ML signal only when Isolation Forest detects an anomaly.
    if (mlResult.anomaly) {
        const mlRiskContribution = 15;

        combined.riskScore = Math.min(
            100,
            (riskAssessment.riskScore || 0) + mlRiskContribution
        );

        combined.riskLevel = getRiskLevel(combined.riskScore);

        combined.recommendations = [
            ...(combined.recommendations || []),
            "Investigate unusual behavioral patterns detected by the Isolation Forest model."
        ];

        combined.mlContribution = mlRiskContribution;
    }

    return combined;
};