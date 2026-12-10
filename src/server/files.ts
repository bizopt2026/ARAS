import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
export const ALLOWED = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".pdf": "application/pdf" } as const;
export const MAX_BYTES = 10 * 1024 * 1024;

export function extOk(name: string) {
  return Object.prototype.hasOwnProperty.call(ALLOWED, path.extname(name).toLowerCase());
}

/** 파일을 uploads/ 에 저장하고 Attachment 행을 만든다. 허용되지 않은 형식이면 오류 문구를 돌려준다. */
export async function saveFiles(files: File[], ownerType: string, ownerId: number, field: string) {
  for (const f of files) {
    if (!extOk(f.name)) return { error: `허용되지 않은 파일 형식입니다: ${f.name} (jpg·png·pdf만 가능)` };
    if (f.size > MAX_BYTES) return { error: `파일이 너무 큽니다(최대 10MB): ${f.name}` };
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  const saved = [];
  for (const f of files) {
    const ext = path.extname(f.name).toLowerCase();
    const storedName = `${randomUUID()}${ext}`;
    await writeFile(path.join(UPLOAD_DIR, storedName), Buffer.from(await f.arrayBuffer()));
    saved.push(
      await db.attachment.create({
        data: { ownerType, ownerId, field, fileName: f.name, storedName, mime: ALLOWED[ext as keyof typeof ALLOWED], size: f.size, createdAt: fmtDateTime(new Date()) },
      }),
    );
  }
  return { saved };
}
