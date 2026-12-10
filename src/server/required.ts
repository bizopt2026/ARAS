import type { ScreenConfig } from "@/lib/list/types";
import { missingRequired } from "@/lib/validate";
import { db } from "@/lib/db";

/** 승인 요청 전에 필수 항목·첨부가 채워졌는지 확인. 빠졌으면 안내 문구. */
export async function missingFor(screen: ScreenConfig, doc: Record<string, unknown>, ownerType: string, ownerId: number): Promise<string | null> {
  const atts = await db.attachment.findMany({ where: { ownerType, ownerId }, select: { field: true } });
  const counts: Record<string, number> = {};
  for (const a of atts) counts[a.field] = (counts[a.field] ?? 0) + 1;
  const missing = missingRequired(screen.formFields ?? [], doc, counts);
  return missing.length ? `필수 항목이 비어 있어 승인 요청할 수 없습니다: ${missing.join(", ")}` : null;
}
