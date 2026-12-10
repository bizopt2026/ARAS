import { describe, it, expect } from "vitest";
import { canTransition, canDelete, canQualityAdvance, nextVoiceSteps } from "@/lib/workflow";
import type { Role } from "@/lib/auth";

const ALL: Role[] = ["ADMIN", "PM", "PARTNER", "SAFETY"];

describe("승인 워크플로", () => {
  it("신규 → 요청: 파트너사 가능", () => expect(canTransition(null, "요청", "PARTNER")).toBe(true));
  it("요청 → 승인: PM 가능, 파트너사 불가", () => {
    expect(canTransition("요청", "승인", "PM")).toBe(true);
    expect(canTransition("요청", "승인", "PARTNER")).toBe(false);
  });
  it("요청 → 반려: PM 가능", () => expect(canTransition("요청", "반려", "PM")).toBe(true));
  it("승인 → 요청: 누구도 불가", () => ALL.forEach((r) => expect(canTransition("승인", "요청", r)).toBe(false)));
  it("반려 → 요청: 파트너사 가능(재요청)", () => expect(canTransition("반려", "요청", "PARTNER")).toBe(true));
  it("요청 → 요청 중복 불가", () => ALL.forEach((r) => expect(canTransition("요청", "요청", r)).toBe(false)));
  it("승인 문서는 삭제 불가, 나머지는 가능", () => {
    expect(canDelete({ approvalStatus: "승인" })).toBe(false);
    expect(canDelete({ approvalStatus: "요청" })).toBe(true);
    expect(canDelete({ approvalStatus: "반려" })).toBe(true);
    expect(canDelete({ approvalStatus: null })).toBe(true);
  });
});

describe("품질평가 상태", () => {
  it("임시저장 → 등록완료 → 수검자검수 → 확인자검수 순서만", () => {
    expect(canQualityAdvance("임시저장", "등록완료")).toBe(true);
    expect(canQualityAdvance("등록완료", "수검자검수")).toBe(true);
    expect(canQualityAdvance("수검자검수", "확인자검수")).toBe(true);
    expect(canQualityAdvance("임시저장", "수검자검수")).toBe(false);
    expect(canQualityAdvance("확인자검수", "임시저장")).toBe(false);
    expect(canQualityAdvance("등록완료", "확인자검수")).toBe(false);
  });
});

describe("안전신문고 상태", () => {
  it("신고 → 접수(관리자) → 조치중/조치완료(PM) → 확인(관리자)", () => {
    expect(nextVoiceSteps({ state: "신고", actionStatus: "" }, "ADMIN")).toEqual(["접수"]);
    expect(nextVoiceSteps({ state: "신고", actionStatus: "" }, "PM")).toEqual([]);
    expect(nextVoiceSteps({ state: "접수", actionStatus: "" }, "PM")).toEqual(["조치중"]);
    expect(nextVoiceSteps({ state: "접수", actionStatus: "조치중" }, "PM")).toEqual(["조치완료"]);
    expect(nextVoiceSteps({ state: "접수", actionStatus: "조치완료" }, "ADMIN")).toEqual(["확인"]);
    expect(nextVoiceSteps({ state: "접수", actionStatus: "확인" }, "ADMIN")).toEqual([]);
  });
});

import { qualityActors } from "@/lib/workflow";
describe("품질평가 단계별 처리 역할", () => {
  it("등록완료는 점검자 측, 수검자검수는 파트너사, 확인자검수는 확인자(관리자·안전보건실)", () => {
    expect(qualityActors("등록완료")).toContain("PM");
    expect(qualityActors("수검자검수")).toContain("PARTNER");
    expect(qualityActors("수검자검수")).not.toContain("PM");
    expect(qualityActors("확인자검수")).toEqual(expect.arrayContaining(["ADMIN", "SAFETY"]));
    expect(qualityActors("확인자검수")).not.toContain("PARTNER");
  });
});
