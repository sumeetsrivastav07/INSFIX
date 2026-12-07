from pydantic import BaseModel, Field


class BehavioralFeatures(BaseModel):

    loginFrequency: int = Field(ge=0)

    failedLoginRate: float = Field(ge=0, le=1)

    unusualLoginHourRatio: float = Field(ge=0, le=1)

    uniqueDeviceCount: int = Field(ge=0)

    fileAccessFrequency: int = Field(ge=0)

    downloadVolume: float = Field(ge=0)

    outboundDataVolume: float = Field(ge=0)


class PredictionResponse(BaseModel):

    success: bool

    prediction: int

    anomaly: bool

    anomalyScore: float

    model: str