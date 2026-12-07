from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException

from app.model import detector
from app.schemas import (
    BehavioralFeatures,
    PredictionResponse
)


@asynccontextmanager
async def lifespan(app: FastAPI):

    detector.load_model()

    yield


app = FastAPI(
    title="INSFIX ML Service",
    description="Behavioral Anomaly Detection using Isolation Forest",
    version="1.0.0",
    lifespan=lifespan
)


@app.get("/")
def home():

    return {
        "success": True,
        "message": "INSFIX ML Service is running"
    }


@app.get("/health")
def health():

    return {
        "success": True,
        "modelLoaded": detector.pipeline is not None
    }


@app.post(
    "/predict",
    response_model=PredictionResponse
)
def predict_anomaly(data: BehavioralFeatures):

    try:

        result = detector.predict(
            data.model_dump()
        )

        return result

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )