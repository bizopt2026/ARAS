"use client";

import { useEffect, useState } from "react";

type Site = { id: number; label: string };

/** 안전신문고 모바일 신고 (로그인 불필요) */
export default function SinmungoMobilePage() {
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [reporter, setReporter] = useState("");
  const [stopWork, setStopWork] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/public/sites")
      .then((r) => r.json())
      .then(setSites)
      .catch(() => setError("사업장 목록을 불러오지 못했습니다."));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!siteId) return setError("사업장을 선택하세요.");
    if (!title.trim()) return setError("제목을 입력하세요.");
    if (!content.trim()) return setError("내용을 입력하세요.");
    const fd = new FormData();
    fd.set("siteId", siteId);
    fd.set("title", title);
    fd.set("content", content);
    fd.set("reporter", reporter);
    fd.set("stopWork", stopWork ? "Y" : "N");
    photos.forEach((p) => fd.append("photos", p));
    setBusy(true);
    const res = await fetch("/api/public/safety-voice", { method: "POST", body: fd });
    setBusy(false);
    if (!res.ok) return setError((await res.json()).error ?? "신고하지 못했습니다.");
    setDone(true);
  };

  const field = "mb-4 block";
  const label = "mb-1.5 block text-[14px] font-bold text-gray-800";
  const input = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px] outline-none focus:border-brand";

  return (
    <main className="mx-auto min-h-[calc(100vh-28px)] max-w-[480px] bg-white px-5 pt-6 pb-10">
      <h1 className="text-xl font-extrabold">
        안전신문고 <span className="text-[13px] font-bold text-red-600">TEST</span>
      </h1>
      <p className="mt-1 mb-6 text-[13px] text-gray-500">현장의 위험 요소를 신고해 주세요. 신고자 정보는 선택 입력입니다.</p>

      {done ? (
        <div className="rounded-lg bg-green-50 p-5 text-center">
          <p className="text-[16px] font-bold text-green-800">신고가 접수되었습니다.</p>
          <p className="mt-1 text-[13px] text-green-700">관리자가 확인 후 조치합니다.</p>
          <button
            className="mt-4 rounded-lg bg-brand px-4 py-2 text-white"
            onClick={() => {
              setDone(false);
              setTitle("");
              setContent("");
              setPhotos([]);
              setStopWork(false);
            }}
          >
            추가 신고하기
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label className={field}>
            <span className={label}>
              사업장 <span className="text-red-600">*</span>
            </span>
            <select aria-label="사업장" className={input} value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              <option value="">사업장 선택</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            <span className={label}>
              제목 <span className="text-red-600">*</span>
            </span>
            <input aria-label="제목" className={input} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className={field}>
            <span className={label}>
              내용 <span className="text-red-600">*</span>
            </span>
            <textarea aria-label="내용" className={`${input} h-32`} maxLength={2000} value={content} onChange={(e) => setContent(e.target.value)} />
          </label>
          <label className={field}>
            <span className={label}>사진</span>
            <input
              aria-label="사진"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              multiple
              className="text-[14px]"
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 5))}
            />
            {photos.length > 0 && <span className="mt-1 block text-[13px] text-gray-500">{photos.length}개 선택됨</span>}
          </label>
          <label className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-[15px] font-bold text-red-700">
            <input type="checkbox" className="h-5 w-5" checked={stopWork} onChange={(e) => setStopWork(e.target.checked)} />
            작업중지 필요
          </label>
          <label className={field}>
            <span className={label}>신고자 (선택)</span>
            <input aria-label="신고자" className={input} maxLength={30} value={reporter} onChange={(e) => setReporter(e.target.value)} placeholder="비워 두면 익명" />
          </label>
          {error && (
            <p data-testid="voice-error" className="mb-3 text-[14px] font-medium text-red-600">
              {error}
            </p>
          )}
          <button disabled={busy} className="w-full rounded-lg bg-brand py-3.5 text-[16px] font-bold text-white disabled:opacity-50">
            신고하기
          </button>
        </form>
      )}
    </main>
  );
}
