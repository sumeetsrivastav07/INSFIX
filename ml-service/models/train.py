import os
import joblib
import numpy as np

from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline


FEATURE_NAMES = [
    "loginFrequency",
    "failedLoginRate",
    "unusualLoginHourRatio",
    "uniqueDeviceCount",
    "fileAccessFrequency",
    "downloadVolume",
    "outboundDataVolume"
]


def generate_normal_data(samples=1500):
    rng = np.random.default_rng(42)

    login_frequency = rng.integers(1, 5, samples)

    failed_login_rate = rng.beta(1, 20, samples)

    unusual_login_ratio = rng.beta(1, 15, samples)

    unique_devices = rng.choice(
        [1, 2],
        samples,
        p=[0.85, 0.15]
    )

    file_access = rng.integers(1, 15, samples)

    download_volume = rng.uniform(
        0,
        10_000_000,
        samples
    )

    outbound_volume = rng.uniform(
        0,
        15_000_000,
        samples
    )

    return np.column_stack([
        login_frequency,
        failed_login_rate,
        unusual_login_ratio,
        unique_devices,
        file_access,
        download_volume,
        outbound_volume
    ])


def train_model():

    print("Generating synthetic behavioral dataset...")

    X = generate_normal_data()

    print("Training Isolation Forest...")

    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        (
            "model",
            IsolationForest(
                n_estimators=200,
                contamination=0.03,
                random_state=42
            )
        )
    ])

    pipeline.fit(X)

    os.makedirs("models", exist_ok=True)

    model_path = "models/isolation_forest.joblib"

    joblib.dump({
        "pipeline": pipeline,
        "feature_names": FEATURE_NAMES
    }, model_path)

    print("\nTraining completed successfully!")
    print(f"Training samples: {len(X)}")
    print(f"Model saved at: {model_path}")


if __name__ == "__main__":
    train_model()