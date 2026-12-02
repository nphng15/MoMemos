from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app import api_asr
from app.api_asr import load_asr
from app.config import Settings, get_settings
from app.mock_data import BILLS, CONTACTS, USER
from app.nlu import understand
from app.nlu_gemini import GeminiNLU
from app.schemas import IntentRequest, IntentResult


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.gemini = None
    # Honour a get_settings override so tests can point at a missing model dir and skip loading.
    settings = app.dependency_overrides.get(get_settings, get_settings)()
    load_asr(app, settings.asr_model_dir)
    app.state.asr_save_dir = settings.asr_save_dir
    yield


app = FastAPI(title='MoMo Trợ Lý Tối Giản', lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:5173', 'http://127.0.0.1:5173'],
    allow_methods=['*'],
    allow_headers=['*'],
)
app.include_router(api_asr.router)


def get_gemini(request: Request) -> GeminiNLU | None:
    """Lazily build the Gemini client on first use, only when an API key is configured."""
    if getattr(request.app.state, 'gemini', None) is None:
        settings = get_settings()
        if settings.gemini_api_key:
            request.app.state.gemini = GeminiNLU(settings)
    return request.app.state.gemini


@app.post('/api/intent', response_model=IntentResult)
async def intent(req: IntentRequest, gemini: GeminiNLU | None = Depends(get_gemini)) -> IntentResult:
    return await understand(req, gemini)


@app.get('/api/health')
def health(request: Request, settings: Settings = Depends(get_settings)) -> dict:
    return {
        'status': 'ok',
        'asr_ready': bool(getattr(request.app.state, 'asr_ready', False)),
        'gemini_configured': bool(settings.gemini_api_key),
    }


@app.get('/api/mock-data')
def mock_data() -> dict:
    return {'user': USER, 'contacts': CONTACTS, 'bills': BILLS}