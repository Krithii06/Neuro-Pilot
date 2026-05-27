from pydantic import BaseModel
from typing import Any, Dict, List, Optional


class Detection(BaseModel):
    class_name: str
    confidence: float
    bbox: Dict[str, float]
    distance_m: Optional[float] = None


class InferenceResult(BaseModel):
    model_id: str
    latency_ms: float
    fps: float
    detections: List[Detection]
    frame_width: int
    frame_height: int


class ModelInfo(BaseModel):
    id: str
    name: str
    version: str
    type: str
    device: str
    input_shape: List[Any]
    output_shape: List[Any]
    loaded: bool
    load_time_ms: float = 0.0


class ModelStatus(BaseModel):
    model_id: str
    fps: float
    avg_latency_ms: float
    loaded: bool


class LoadModelRequest(BaseModel):
    model_id: str
    model_path: str
    device: Optional[str] = None
    model_type: str = "detection"


class InferenceRequest(BaseModel):
    model_id: str
    confidence_threshold: float = 0.65
