from fastapi import APIRouter, HTTPException, Request
from ..models.schemas import LoadModelRequest, ModelInfo
from loguru import logger

router = APIRouter()


@router.get("/", response_model=list[ModelInfo])
async def list_models(request: Request):
    engine = request.app.state.engine
    return engine.list_models()


@router.post("/load", response_model=ModelInfo)
async def load_model(req: LoadModelRequest, request: Request):
    engine = request.app.state.engine
    try:
        info = await engine.load_model(
            model_id=req.model_id,
            model_path=req.model_path,
            model_type=req.model_type,
            device=req.device,
        )
        return info
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Load model failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{model_id}")
async def unload_model(model_id: str, request: Request):
    engine = request.app.state.engine
    await engine.unload_model(model_id)
    return {"message": f"Model '{model_id}' unloaded"}


@router.get("/{model_id}/status")
async def model_status(model_id: str, request: Request):
    engine = request.app.state.engine
    status = engine.get_model_status(model_id)
    if status is None:
        raise HTTPException(status_code=404, detail=f"Model '{model_id}' not found")
    return status
