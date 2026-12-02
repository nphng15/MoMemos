USER = {'displayName': 'Bác Nguyễn Văn Hùng', 'greeting': 'Chào buổi sáng!', 'phone': '0912 ••• 889', 'carrier': 'Viettel'}
CONTACTS = [
    {'id': 'contact-kien', 'name': 'Con trai Kiên', 'relationship': 'Con trai', 'aliases': ['kien', 'con trai kien', 'con trai', 'anh kien', 'be kien'], 'phone': '0908 ••• 412', 'avatarEmoji': '👨'},
    {'id': 'contact-ut', 'name': 'Thằng Út (Minh Quân)', 'relationship': 'Thằng Út', 'aliases': ['ut', 'thang ut', 'quan', 'em ut', 'con ut'], 'phone': '0987 ••• 321', 'avatarEmoji': '🧑'},
    {'id': 'contact-lan', 'name': 'Bà xã Lan', 'relationship': 'Bà xã', 'aliases': ['lan', 'ba xa', 'vo', 'co lan', 'me kien'], 'phone': '0909 ••• 233', 'avatarEmoji': '👩'},
    {'id': 'contact-vy', 'name': 'Cháu gái Thảo Vy', 'relationship': 'Cháu gái', 'aliases': ['vy', 'chau vy', 'be vy', 'chau gai'], 'phone': '0938 ••• 566', 'avatarEmoji': '👧'},
]
BILLS = [
    {'id': 'bill-electric', 'type': 'electric_bill', 'provider': 'Điện lực EVN — Nhà mình', 'customerCode': 'PE0400018294', 'period': 'Tháng 12/2026', 'amount': 685_000, 'address': '124 Nguyễn Đình Chiểu, Q.3'},
    {'id': 'bill-water', 'type': 'water_bill', 'provider': 'Cấp nước SAWACO — Nhà mình', 'customerCode': 'WA0400219582', 'period': 'Tháng 12/2026', 'amount': 142_000, 'address': '124 Nguyễn Đình Chiểu, Q.3'},
]

def contact_ids() -> set[str]:
    return {contact['id'] for contact in CONTACTS}
