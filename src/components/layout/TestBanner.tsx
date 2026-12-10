export default function TestBanner() {
  return (
    <div
      data-testid="test-banner"
      className="fixed inset-x-0 top-0 z-[2000] flex h-7 items-center justify-center bg-red-600 text-[13px] font-bold tracking-wide text-white"
    >
      TEST 환경 — 실제 아라스가 아닙니다
    </div>
  );
}
