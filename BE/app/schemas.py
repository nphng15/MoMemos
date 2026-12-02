from typing import Literal
from pydantic import BaseModel, Field


class Pending(BaseModel):
    recipient_id: str | None = None
    amount: int | None = None


class IntentRequest(BaseModel):
    text: str
    stage: Literal['home', 'confirm'] = 'home'
    pending: Pending | None = None


class IntentResult(BaseModel):
    intent: Literal['transfer', 'electric_bill', 'water_bill', 'topup', 'confirm', 'cancel', 'unknown']
    recipient_id: str | None = None
    amount: int | None = None
    missing: list[Literal['recipient', 'amount']] = Field(default_factory=list)
    reply: str
    source: Literal['gemini', 'rules'] = 'rules'
