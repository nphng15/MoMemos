import json
from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from app.config import Settings
from app.mock_data import BILLS, CONTACTS
from app.schemas import IntentRequest, IntentResult


class GeminiIntent(BaseModel):
    intent: Literal['transfer', 'electric_bill', 'water_bill', 'topup', 'confirm', 'cancel', 'unknown']
    recipient_id: str | None = None
    amount: int | None = None
    missing: list[Literal['recipient', 'amount']] = Field(default_factory=list)
    reply: str


def _contacts() -> str:
    return '\n'.join(
        f"- id={c['id']}; tên={c['name']}; quan hệ={c['relationship']}; bí danh={', '.join(c['aliases'])}" for c in CONTACTS
    )


def _bills() -> str:
    return '\n'.join(f"- {b['type']}: {b['provider']}, kỳ {b['period']}, số tiền {b['amount']} VND" for b in BILLS)


SYSTEM_PROMPT = f"""Bạn là bộ hiểu ý định cho "Trợ Lý Tối Giản" của MoMo, dành cho người lớn tuổi nói tiếng Việt.
Câu nói có thể do nhận dạng giọng nói tạo ra nên có thể thiếu dấu, sai chính tả hoặc dùng từ địa phương.
Chỉ trả về JSON đúng schema.

Danh bạ (chỉ được dùng các id này cho recipient_id):
{_contacts()}

Hóa đơn của nhà mình:
{_bills()}

Các intent:
- transfer: chuyển tiền cho người trong danh bạ.
- electric_bill: đóng tiền điện. water_bill: đóng tiền nước. Nếu người dùng không nói số tiền thì amount = số tiền hóa đơn ở trên.
- topup: nạp tiền điện thoại cho chính mình. Không nói số tiền thì amount = 100000.
- confirm / cancel: CHỈ dùng khi stage = "confirm".
- unknown: không hiểu hoặc không thuộc các việc trên.

Quy tắc stage:
- stage = "home": người dùng đang ở màn hình chính, không được trả confirm hoặc cancel.
- stage = "confirm": người dùng đang xem màn hình xác nhận giao dịch. Chỉ trả confirm khi người dùng đồng ý rõ ràng, không kèm bất kỳ ý phủ định hay do dự nào ("ừ", "đúng rồi", "chuyển đi", "xác nhận", "được rồi", "ok", "vâng").
  Các câu phủ định hoặc do dự là cancel: "không", "không đúng", "không phải", "sai rồi", "thôi", "hủy", "bỏ qua", "chưa đúng", "chưa", "đừng", "đừng chuyển", "dừng lại", "khoan", "khoan đã", "chờ đã", "đợi đã", "để sau".
  Phủ định luôn thắng: câu có cả từ đồng ý lẫn từ phủ định/do dự (ví dụ "đừng chuyển", "khoan chuyển đi đã") là cancel.
  Câu không rõ là đồng ý hay từ chối thì trả unknown. Không bao giờ đoán là confirm.
- Nếu có "pending" (thông tin chuyển tiền đang dở) mà người dùng bổ sung người nhận hoặc số tiền, trả transfer và giữ phần pending còn lại.

Quy tắc số tiền: đổi lời nói thành số nguyên VND.
- "năm trăm nghìn" / "năm trăm ngàn" / "500k" = 500000; "hai trăm năm mươi nghìn" = 250000.
- "một triệu" / "một củ" = 1000000; "một triệu hai" = 1200000; "một triệu rưỡi" = 1500000; "hai trăm rưỡi" (nghìn) = 250000.
- Không nghe rõ số tiền thì amount = null.

Với transfer: missing liệt kê "recipient" nếu chưa rõ người nhận, "amount" nếu chưa rõ số tiền.

reply: một câu tiếng Việt ngắn, lịch sự, trung tính. Không dùng danh xưng (bác, con, cháu, anh, chị, em) và không thêm "ạ", "nhé".
Ví dụ: hỏi lại "Chuyển cho Con trai Kiên bao nhiêu tiền?", đủ thông tin thì "Vui lòng kiểm tra lại thông tin."
"""


class GeminiNLU:
    def __init__(self, settings: Settings):
        if not settings.gemini_api_key:
            raise ValueError('GEMINI_API_KEY is not configured')
        self.model = settings.gemini_model
        self.client = genai.Client(
            api_key=settings.gemini_api_key,
            # '*-latest' model aliases are only served on v1beta
            http_options=types.HttpOptions(api_version='v1beta'),
        )
        self.config = types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type='application/json',
            response_schema=GeminiIntent,
            temperature=0,
        )

    async def parse(self, req: IntentRequest) -> IntentResult:
        payload = json.dumps(
            {'text': req.text, 'stage': req.stage, 'pending': req.pending.model_dump() if req.pending else None},
            ensure_ascii=False,
        )
        response = await self.client.aio.models.generate_content(model=self.model, contents=payload, config=self.config)
        if not response.text:
            raise ValueError('Gemini returned an empty response')
        parsed = GeminiIntent.model_validate_json(response.text)
        return IntentResult(**parsed.model_dump(), source='gemini')