import io
import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from PIL import Image
from loguru import logger
from ..models.schemas import InferenceResult

router = APIRouter()


@router.post("/detect", response_model=InferenceResult)
async def detect(
    request: Request,
    model_id: str = Form(...),
    confidence: float = Form(0.65),
    file: UploadFile = File(...),
):
    """Run object detection on an uploaded image frame."""
    engine = request.app.state.engine

    try:
        raw = await file.read()
        image = Image.open(io.BytesIO(raw)).convert("RGB")
        frame = np.array(image)
        result = await engine.run_detection(model_id, frame, confidence)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Inference failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/metrics")
async def inference_metrics(request: Request):
    """Return current inference runtime metrics for all loaded models."""
    engine = request.app.state.engine
    models = engine.list_models()
    return [
        {
            "model_id": m.id,
            "fps": engine.get_model_status(m.id).fps if engine.get_model_status(m.id) else 0,
            "latency_ms": engine.get_model_status(m.id).avg_latency_ms if engine.get_model_status(m.id) else 0,
        }
        for m in models
    ]
