const ML_SERVICE_URL =
    process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

export const predictBehavioralAnomaly = async (features) => {
    try {
        const response = await fetch(
            `${ML_SERVICE_URL}/predict`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(features),
                signal: AbortSignal.timeout(5000)
            }
        );

        if (!response.ok) {
            throw new Error(`ML service returned ${response.status}`);
        }

        const result = await response.json();

        return {
            available: true,
            ...result
        };

    } catch (error) {
        console.error("ML Service unavailable:", error.message);

        return {
            available: false,
            anomaly: false,
            prediction: null,
            anomalyScore: null,
            model: "IsolationForest",
            error: error.message
        };
    }
};