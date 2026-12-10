import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { UPLOAD_DIR } from "@/server/files";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const a = await db.attachment.findUnique({ where: { id: Number((await params).id) } });
  if (!a) return NextResponse.json({ error: "파일이 없습니다." }, { status: 404 });
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, path.basename(a.storedName)));
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "content-type": a.mime,
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(a.fileName)}`,
      },
    });
  } catch {
    return NextResponse.json({ error: "파일이 없습니다." }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await db.attachment.deleteMany({ where: { id: Number((await params).id) } });
  return NextResponse.json({ ok: true });
}
