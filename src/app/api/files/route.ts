import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { saveFiles } from "@/server/files";
import { RESOURCES } from "@/server/resources";
import { ownerCheck } from "@/server/guards";

const MODELS = new Set(Object.values(RESOURCES).map((r) => r.model));

/** 첨부 목록: ?ownerType=&ownerId= */
export async function GET(req: NextRequest) {
  const ownerType = req.nextUrl.searchParams.get("ownerType") ?? "";
  const ownerId = Number(req.nextUrl.searchParams.get("ownerId"));
  if (!MODELS.has(ownerType) || !Number.isInteger(ownerId)) return NextResponse.json([]);
  const list = await db.attachment.findMany({ where: { ownerType, ownerId }, orderBy: { id: "asc" } });
  return NextResponse.json(list.map(({ storedName: _s, ...a }) => a));
}

/** 업로드: multipart (ownerType, ownerId, field, files[]) */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const ownerType = String(form.get("ownerType") ?? "");
  const ownerId = Number(form.get("ownerId"));
  const field = String(form.get("field") ?? "file");
  if (!MODELS.has(ownerType) || !Number.isInteger(ownerId)) return NextResponse.json({ error: "첨부 대상이 올바르지 않습니다." }, { status: 400 });
  const blocked = await ownerCheck(ownerType, ownerId);
  if (blocked) return NextResponse.json({ error: blocked.error }, { status: blocked.status });
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const r = await saveFiles(files, ownerType, ownerId, field);
  if ("error" in r) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json({ count: r.saved.length }, { status: 201 });
}
