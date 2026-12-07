import os
import joblib
import numpy as np


BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "isolation_forest.joblib"
)


class BehavioralAnomalyDetector:

    def __init__(self):
        self.pipeline = None
        self.feature_names = None

    # Load trained model
    def load_model(self):

        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Trained Isolation Forest model not found: {MODEL_PATH}"
            )

        artifact = joblib.load(MODEL_PATH)

        if "pipeline" not in artifact or "feature_names" not in artifact:
            raise ValueError("Invalid model artifact structure")

        self.pipeline = artifact["pipeline"]
        self.feature_names = artifact["feature_names"]

        if not self.feature_names:
            raise ValueError("Model feature names are missing")

        print("Isolation Forest model loaded successfully")

    # Predict behavioral anomaly
    def predict(self, features):

        if self.pipeline is None:
            raise RuntimeError("Model is not loaded")

        if not isinstance(features, dict):
            raise ValueError("Features must be provided as a dictionary")

        missing_features = [
            name for name in self.feature_names
            if name not in features
        ]

        if missing_features:
            raise ValueError(
                f"Missing features: {missing_features}"
            )

        values = [
            features[name]
            for name in self.feature_names
        ]

        X = np.array(values, dtype=float).reshape(1, -1)

        if not np.all(np.isfinite(X)):
            raise ValueError("Feature values must be finite numbers")

        if np.any(X < 0):
            raise ValueError("Feature values cannot be negative")

        # Isolation Forest prediction
        prediction = int(
            self.pipeline.predict(X)[0]
        )

        anomaly = prediction == -1

        # Decision function
        decision_score = float(
            self.pipeline.decision_function(X)[0]
        )

        # Transform score into an anomaly indicator (not probability)
        anomaly_score = float(
            1 / (1 + np.exp(np.clip(10 * decision_score, -500, 500)))
        )

        return {
            "success": True,
            "prediction": prediction,
            "anomaly": anomaly,
            "anomalyScore": round(anomaly_score, 4),
            "model": "IsolationForest"
        }


# Shared detector instance
detector = BehavioralAnomalyDetector()