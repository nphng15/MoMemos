/**
 * Thanh trạng thái giả của khung điện thoại (chỉ hiện trên màn hình lớn).
 * aria-hidden nên không bị hiệu ứng chuyển trang làm trượt (xem global.css).
 */
export function DeviceStatusBar() {
  return (
    <div
      aria-hidden="true"
      className="hidden sm:flex absolute inset-x-0 top-0 z-30 h-11 items-center justify-between px-8 pointer-events-none font-title text-[15px] text-[#111]"
    >
      <span className="w-14">9:41</span>
      <span data-island className="w-[112px] h-[30px] rounded-full bg-black" />
      <span className="w-14 flex items-center justify-end gap-1">
        <span className="material-symbols-outlined material-filled text-[16px]">signal_cellular_alt</span>
        <span className="material-symbols-outlined material-filled text-[16px]">wifi</span>
        <span className="material-symbols-outlined material-filled text-[18px] rotate-90">battery_full</span>
      </span>
    </div>
  );
}
