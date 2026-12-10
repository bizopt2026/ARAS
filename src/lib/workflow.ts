import type { Role } from "./auth";

export type WriteStatus = "임시저장" | "작성완료";
export type ApprovalStatus = "요청" | "승인" | "반려";
export type QualityStatus = "임시저장" | "등록완료" | "수검자검수" | "확인자검수";

const REQUESTERS: Role[] = ["PARTNER", "PM", "ADMIN"];
const APPROVERS: Role[] = ["PM", "ADMIN"];

/**
 * 승인 상태 전이.
 * - (없음) → 요청, 반려 → 요청(재요청): 작성자 측(파트너사·PM·관리자)
 * - 요청 → 승인/반려: PM·관리자
 * - 승인은 종결 상태: 어디로도 가지 않는다.
 */
export function canTransition(from: ApprovalStatus | null, to: ApprovalStatus, role: Role): boolean {
  if (to === "요청") return (from === null || from === "반려") && REQUESTERS.includes(role);
  if (to === "승인" || to === "반려") return from === "요청" && APPROVERS.includes(role);
  return false;
}

export function canDelete(doc: { approvalStatus: ApprovalStatus | null }): boolean {
  return doc.approvalStatus !== "승인";
}

/** 문서를 수정할 수 있는가: 승인·요청 중인 문서는 수정 불가 */
export function canEdit(doc: { approvalStatus: ApprovalStatus | null }): boolean {
  return doc.approvalStatus === null || doc.approvalStatus === "반려";
}

export function availableTransitions(from: ApprovalStatus | null, role: Role): ApprovalStatus[] {
  return (["요청", "승인", "반려"] as ApprovalStatus[]).filter((to) => canTransition(from, to, role));
}

const QUALITY_ORDER: QualityStatus[] = ["임시저장", "등록완료", "수검자검수", "확인자검수"];
/** 품질평가: 한 단계씩 앞으로만 */
export function canQualityAdvance(from: QualityStatus, to: QualityStatus): boolean {
  return QUALITY_ORDER.indexOf(to) === QUALITY_ORDER.indexOf(from) + 1;
}
/** 품질평가 각 단계로 넘길 수 있는 역할 */
export function qualityActors(to: QualityStatus): Role[] {
  if (to === "등록완료") return ["ADMIN", "PM", "SAFETY"];
  if (to === "수검자검수") return ["PARTNER", "ADMIN"];
  if (to === "확인자검수") return ["ADMIN", "SAFETY"];
  return [];
}
export function nextQualityStatus(from: QualityStatus): QualityStatus | null {
  return QUALITY_ORDER[QUALITY_ORDER.indexOf(from) + 1] ?? null;
}

/** 안전신문고: 신고 → 접수(관리자) → 조치중 → 조치완료(PM) → 확인(관리자) */
export function nextVoiceSteps(v: { state: string; actionStatus: string }, role: Role): string[] {
  const admin = role === "ADMIN" || role === "SAFETY";
  if (v.state === "신고") return admin ? ["접수"] : [];
  if (v.state !== "접수") return [];
  if (v.actionStatus === "") return role === "PM" ? ["조치중"] : [];
  if (v.actionStatus === "조치중") return role === "PM" ? ["조치완료"] : [];
  if (v.actionStatus === "조치완료") return admin ? ["확인"] : [];
  return [];
}
