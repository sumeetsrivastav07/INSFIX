import joblib
import numpy as np

from sklearn.metrics import (
    confusion_matrix,
    classification_report,
    accuracy_score,
    precision_score,
    recall_score,
    f1_score
)


MODEL_PATH = "models/isolation_forest.joblib"

FEATURE_NAMES = [
    "loginFrequency",
    "failedLoginRate",
    "unusualLoginHourRatio",
    "uniqueDeviceCount",
    "fileAccessFrequency",
    "downloadVolume",
    "outboundDataVolume"
]


def generate_evaluation_data(samples=1000):

    rng = np.random.default_rng(42)

    # Normal behavioral activity
    normal = np.column_stack([
        rng.integers(1, 5, samples),
        rng.beta(1, 20, samples),
        rng.beta(1, 15, samples),
        rng.choice([1, 2], samples, p=[0.85, 0.15]),
        rng.integers(1, 15, samples),
        rng.uniform(0, 10_000_000, samples),
        rng.uniform(0, 15_000_000, samples)
    ])

    # Suspicious behavioral activity
    suspicious = np.column_stack([
        rng.integers(10, 25, samples),
        rng.uniform(0.4, 1.0, samples),
        rng.uniform(0.5, 1.0, samples),
        rng.integers(3, 9, samples),
        rng.integers(30, 100, samples),
        rng.uniform(50_000_000, 200_000_000, samples),
        rng.uniform(100_000_000, 1_000_000_000, samples)
    ])

    X = np.vstack([normal, suspicious])

    # 0 = Normal, 1 = Suspicious
    y_true = np.concatenate([
        np.zeros(samples, dtype=int),
        np.ones(samples, dtype=int)
    ])

    return X, y_true


def evaluate_model():

    print("\n========== INSFIX MODEL EVALUATION ==========\n")

    # Load existing trained model
    artifact = joblib.load(MODEL_PATH)

    pipeline = artifact["pipeline"]
    feature_names = artifact["feature_names"]

    if feature_names != FEATURE_NAMES:
        raise ValueError("Model feature names do not match evaluation features")

    print("PASS: Existing Isolation Forest model loaded")

    # Generate evaluation dataset
    X_test, y_true = generate_evaluation_data()

    print(f"Total test samples: {len(X_test)}")
    print(f"Normal samples: {np.sum(y_true == 0)}")
    print(f"Suspicious samples: {np.sum(y_true == 1)}")

    # Isolation Forest:
    # 1 = Normal
    # -1 = Anomaly

    predictions = pipeline.predict(X_test)

    # Convert predictions:
    # 1 = Suspicious
    # 0 = Normal

    y_pred = (predictions == -1).astype(int)

    # Evaluation metrics
    accuracy = accuracy_score(y_true, y_pred)

    precision = precision_score(
        y_true,
        y_pred,
        zero_division=0
    )

    recall = recall_score(
        y_true,
        y_pred,
        zero_division=0
    )

    f1 = f1_score(
        y_true,
        y_pred,
        zero_division=0
    )

    matrix = confusion_matrix(
        y_true,
        y_pred,
        labels=[0, 1]
    )

    tn, fp, fn, tp = matrix.ravel()

    false_positive_rate = (
        fp / (fp + tn)
        if (fp + tn) > 0 else 0
    )

    detection_rate = (
        tp / (tp + fn)
        if (tp + fn) > 0 else 0
    )

    print("\n========== CONFUSION MATRIX ==========\n")

    print("                 Predicted")
    print("              Normal  Suspicious")
    print(f"Actual Normal    {tn:5}    {fp:5}")
    print(f"Actual Susp.     {fn:5}    {tp:5}")

    print("\n========== PERFORMANCE METRICS ==========\n")

    print(f"Accuracy:              {accuracy:.4f}")
    print(f"Precision:             {precision:.4f}")
    print(f"Recall:                {recall:.4f}")
    print(f"F1-Score:              {f1:.4f}")
    print(f"False Positive Rate:   {false_positive_rate:.4f}")
    print(f"Detection Rate:        {detection_rate:.4f}")

    print("\n========== CLASSIFICATION REPORT ==========\n")

    print(
        classification_report(
            y_true,
            y_pred,
            target_names=["Normal", "Suspicious"],
            zero_division=0
        )
    )

    print("========== EVALUATION COMPLETED ==========\n")


if __name__ == "__main__":
    evaluate_model()