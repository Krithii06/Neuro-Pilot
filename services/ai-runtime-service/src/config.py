from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    port: int = 8090
    debug: bool = False

    # AI inference configuration
    ai_device: Literal["cpu", "cuda", "tensorrt", "onnx_cpu", "onnx_cuda"] = "cpu"
    max_batch_size: int = 4
    target_fps: int = 30
    confidence_threshold: float = 0.65
    nms_threshold: float = 0.45

    # Model paths
    model_dir: str = "./ai/models"
    tensorrt_cache: str = "./ai/cache/tensorrt"

    # Telemetry
    telemetry_host: str = "localhost"
    telemetry_port: int = 8080

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
