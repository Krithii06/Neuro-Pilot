"""
NeuroPilot AI Runtime Service
Edge AI inference engine supporting ONNX Runtime and TensorRT.
Exposes FastAPI endpoints for model management and inference.
"""

from contextlib import asynccontextmanager
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import make_asgi_app
from loguru import logger

from .config import settings
from .engine.inference_engine import InferenceEngine
from .routes import models, inference, health


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("NeuroPilot AI Runtime Service starting...")
    engine = InferenceEngine(
        device=settings.ai_device,
        max_batch_size=settings.max_batch_size,
    )
    await engine.initialize()
    app.state.engine = engine
    logger.info(f"AI Runtime ready on device: {settings.ai_device}")
    yield
    logger.info("Shutting down AI Runtime...")
    await engine.shutdown()


app = FastAPI(
    title="NeuroPilot AI Runtime Service",
    description="Edge AI inference engine for autonomous robotics",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Prometheus metrics
metrics_app = make_asgi_app()
app.mount("/metrics", metrics_app)

# Routes
app.include_router(health.router, tags=["health"])
app.include_router(models.router, prefix="/api/models", tags=["models"])
app.include_router(inference.router, prefix="/api/inference", tags=["inference"])


if __name__ == "__main__":
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=settings.debug,
        log_level="info",
        access_log=True,
    )
