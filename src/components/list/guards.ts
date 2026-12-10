import type { Row, ScreenConfig } from "@/lib/list/types";
import { canDelete, type ApprovalStatus } from "@/lib/workflow";

/** 목록 화면 버튼 동작 전에 확인하는 규칙 */
export const listGuards = {
  deleteBlocked(config: ScreenConfig, rows: Row[]): string | null {
    if (config.approval !== "approval") return null;
    const bad = rows.filter((r) => !canDelete({ approvalStatus: (r.approvalStatus as ApprovalStatus | null) ?? null }));
    return bad.length ? `승인된 문서는 삭제할 수 없습니다. (${bad.length}건)` : null;
  },
};
