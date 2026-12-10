import { describe, it, expect } from "vitest";
import { missingRequired } from "@/lib/validate";
import type { FormField } from "@/lib/list/types";

const fields: FormField[] = [
  { key: "projectId", label: "프로젝트명", type: "project", required: true },
  { key: "eduTime", label: "교육시간", type: "timeRange", keys: ["startTime", "endTime"], required: true },
  { key: "eduType", label: "교육종류", type: "radio", required: true },
  { key: "specialWork", label: "세부 작업", type: "select", required: true, enabledWhen: { key: "eduType", startsWith: "특별" } },
  { key: "photo", label: "교육사진", type: "file", required: true, minFiles: 1 },
  { key: "etc", label: "기타", type: "text" },
];

describe("missingRequired (서버·화면 공통 필수값 검사)", () => {
  it("빈 필수값과 첨부 부족을 모두 알려준다", () => {
    expect(missingRequired(fields, { projectId: 1, startTime: "09:00", endTime: "10:00" }, {})).toEqual(["교육종류", "교육사진"]);
  });
  it("비활성 조건 필드는 건너뛰고, 활성이면 검사", () => {
    const v = { projectId: 1, startTime: "09:00", endTime: "10:00", eduType: "정기" };
    expect(missingRequired(fields, v, { photo: 1 })).toEqual([]);
    expect(missingRequired(fields, { ...v, eduType: "특별안전교육" }, { photo: 1 })).toEqual(["세부 작업"]);
  });
  it("종료가 시작보다 이르면 시간 누락으로 본다", () => {
    expect(missingRequired(fields, { projectId: 1, startTime: "10:00", endTime: "09:00", eduType: "정기" }, { photo: 1 })).toEqual(["교육시간"]);
  });
  it("숫자 0은 값으로 인정", () => {
    expect(missingRequired([{ key: "n", label: "N", type: "number", required: true }], { n: 0 }, {})).toEqual([]);
  });
});
