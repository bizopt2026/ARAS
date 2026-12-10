import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { extOk, MAX_BYTES, saveFiles } from "@/server/files";

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

/** 안전신문고 신고(로그인 불필요) */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const siteId = Number(form.get("siteId"));
  const title = String(form.get("title") ?? "").trim();
  const content = String(form.get("content") ?? "").trim();
  const stopWork = form.get("stopWork") === "Y" ? "Y" : "N";
  const reporter = String(form.get("reporter") ?? "").trim().slice(0, 30) || "익명";
  const photos = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);

  if (!Number.isInteger(siteId)) return bad("사업장을 선택하세요.");
  if (!title || title.length > 100) return bad("제목을 입력하세요(100자 이내).");
  if (!content || content.length > 2000) return bad("내용을 입력하세요(2000자 이내).");
  if (photos.length > 5) return bad("사진은 5장까지 올릴 수 있습니다.");
  if (photos.some((p) => !extOk(p.name) || p.size > MAX_BYTES)) return bad("사진은 jpg·png·pdf, 10MB 이하만 가능합니다.");

  const site = await db.site.findUnique({ where: { id: siteId }, include: { project: true } });
  if (!site) return bad("사업장을 찾을 수 없습니다.");

  const voice = await db.safetyVoice.create({
    data: {
      projectId: site.projectId,
      siteId: site.id,
      location: `${site.project.name} / ${site.address}`,
      title,
      content,
      stopWork,
      reportedAt: fmtDateTime(new Date()),
      reporter,
      state: "신고",
    },
  });
  if (photos.length) await saveFiles(photos, "safetyVoice", voice.id, "photo");
  return NextResponse.json({ id: voice.id }, { status: 201 });
}
