import type { Role } from "./auth";
import type { Row, ScreenConfig } from "./list/types";
import { availableTransitions, nextQualityStatus, nextVoiceSteps, type ApprovalStatus, type QualityStatus } from "./workflow";

export type TransitionButton = { to: string; label: string; tone: "primary" | "danger" | "line" };

/** 상세 화면에 보일 상태 전이 버튼 */
export function detailTransitions(config: ScreenConfig, row: Row, role: Role): TransitionButton[] {
  if (config.approval === "approval") {
    return availableTransitions((row.approvalStatus as ApprovalStatus | null) ?? null, role).map((to) => ({
      to,
      label: to === "요청" ? (row.approvalStatus === "반려" ? "재요청" : "승인 요청") : to,
      tone: to === "반려" ? "danger" : to === "승인" ? "primary" : "line",
    }));
  }
  if (config.approval === "quality") {
    const next = nextQualityStatus(row.status as QualityStatus);
    const allowed = next === "등록완료" ? ["ADMIN", "PM", "SAFETY"] : next === "수검자검수" ? ["PARTNER", "ADMIN"] : ["ADMIN", "SAFETY"];
    return next && allowed.includes(role) ? [{ to: next, label: `${next} 처리`, tone: "primary" }] : [];
  }
  if (config.approval === "voice") {
    return nextVoiceSteps({ state: String(row.state ?? ""), actionStatus: String(row.actionStatus ?? "") }, role).map((to) => ({ to, label: `${to} 처리`, tone: "primary" }));
  }
  if (config.resource === "workSupportCheck" && row.status === "점검완료" && row.confirmStatus !== "확인" && (role === "ADMIN" || role === "SAFETY")) {
    return [{ to: "확인", label: "확인 처리", tone: "primary" }];
  }
  return [];
}
