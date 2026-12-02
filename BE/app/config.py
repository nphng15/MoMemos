import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BE_DIR = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class Settings:
    gemini_api_key: str | None = None
    gemini_model: str = 'gemini-flash-lite-latest'
    gemini_timeout_s: float = 4.0
    asr_model_dir: Path = BE_DIR / 'models' / 'sherpa-onnx-zipformer-vi-2025-04-20'
    asr_save_dir: Path | None = None


@lru_cache
def get_settings() -> Settings:
    load_dotenv(BE_DIR / '.env')
    model_dir = os.getenv('ASR_MODEL_DIR')
    save_dir = os.getenv('ASR_SAVE_DIR')
    return Settings(
        gemini_api_key=os.getenv('GEMINI_API_KEY') or None,
        gemini_model=os.getenv('GEMINI_MODEL') or 'gemini-flash-lite-latest',
        gemini_timeout_s=float(os.getenv('GEMINI_TIMEOUT_S') or 4.0),
        asr_model_dir=(BE_DIR / model_dir).resolve() if model_dir else Settings.asr_model_dir,
        asr_save_dir=(BE_DIR / save_dir).resolve() if save_dir else None,
    )
