import type { ColumnDef, FilterField, FormField, ScreenConfig } from "@/lib/list/types";
import { CODES } from "../codes";

const hqFilters: FilterField[] = [
  { key: "hq", label: "본부", type: "select", options: CODES.HQ },
  { key: "projectCode", label: "프로젝트코드", type: "text" },
  { key: "projectName", label: "프로젝트명", type: "text" },
];
const projectCols: ColumnDef[] = [
  { key: "hq", header: "본부", sortable: true },
  { key: "projectCode", header: "프로젝트코드", sortable: true },
  { key: "projectName", header: "프로젝트명", sortable: true, link: true, align: "left" },
];
const evalFile: FormField = { key: "file", label: "위험성평가표", type: "file", required: true, minFiles: 1 };

export const riskFirstScreen: ScreenConfig = {
  menuCode: "W07S04",
  title: "최초 위험성평가표 관리",
  resource: "riskFirst",
  notice: "프로젝트 착공일로부터 7일 이내 최초위험성평가를 등록하시길 바랍니다.",
  filters: [
    ...hqFilters,
    // 미등록 행은 등록일자가 없으므로 기간 기본값을 두지 않는다.
    { key: "createdAt", label: "등록일자", type: "dateRange", noDefault: true },
    { key: "createdBy", label: "등록자", type: "text" },
    { key: "registered", label: "등록여부", type: "select", options: ["등록", "미등록"] },
  ],
  columns: [
    ...projectCols,
    { key: "registered", header: "등록여부", sortable: true },
    { key: "createdBy", header: "등록자", sortable: true },
    { key: "createdAt", header: "등록일자", format: "date", sortable: true },
    { key: "writeStatus", header: "작성구분", sortable: true },
  ],
  actions: ["delete", "template", "excel"],
  checkable: true,
  defaultSort: "projectCode,asc",
  rowTone: (r) => (r.overdue ? "red" : undefined),
  formFields: [{ key: "projectId", label: "프로젝트명", type: "project", required: true, showInfo: true }, evalFile],
};

function periodic(menuCode: string, title: string, type: "MOMENT" | "REGULAR", notice?: string): ScreenConfig {
  return {
    menuCode,
    title,
    resource: "riskAssessment",
    params: { type },
    notice,
    approval: "approval",
    filters: [
      ...hqFilters,
      { key: "createdAt", label: "등록일자", type: "dateRange" },
      { key: "createdBy", label: "등록자", type: "text" },
      { key: "approvalStatus", label: "검토상태", type: "select", options: CODES.APPROVAL_STATUS },
    ],
    columns: [
      ...projectCols,
      { key: "partnerName", header: "파트너사명", sortable: true },
      { key: "round", header: "차수", sortable: true },
      { key: "createdBy", header: "등록자", sortable: true },
      { key: "createdAt", header: "등록일자", format: "date", sortable: true },
      { key: "writeStatus", header: "작성구분", sortable: true },
      { key: "approvalStatus", header: "검토상태", sortable: true },
    ],
    actions: ["delete", "add", "template", "excel"],
    checkable: true,
    defaultSort: "createdAt,desc",
    formFields: [
      { key: "projectId", label: "프로젝트명", type: "project", required: true },
      { key: "partnerId", label: "파트너사명", type: "partner", required: true },
      { key: "round", label: "차수", type: "number", required: true, defaultValue: 1, suffix: "차" },
      evalFile,
    ],
  };
}

export const riskMomentScreen = periodic(
  "W07S05",
  "수시 위험성평가표 관리",
  "MOMENT",
  "최초 위험성평가 실시 후 매월마다(30일 이내) 수시 위험성평가표를 등록하시기 바랍니다.",
);

// TODO: 원본 확인 필요 — 정기 위험성평가표(W07S06) 화면은 원본 미확인이라 수시와 같은 검색조건·컬럼으로 만들었다.
export const riskRegularScreen = periodic("W07S06", "정기 위험성평가표 관리", "REGULAR");

export const riskMeetingScreen: ScreenConfig = {
  menuCode: "W07S12",
  title: "위험성평가표 회의 관리",
  resource: "riskMeeting",
  notice: "위험성평가 회의는 매월 1회 실시후 등록하시기 바랍니다.",
  filters: [
    ...hqFilters,
    { key: "writtenAt", label: "작성기간", type: "dateRange" },
    { key: "writer", label: "작성자", type: "text" },
    { key: "writeStatus", label: "작성구분", type: "select", options: CODES.WRITE_STATUS },
  ],
  columns: [
    ...projectCols,
    { key: "round", header: "차수", sortable: true },
    { key: "writer", header: "작성자", sortable: true },
    { key: "writtenAt", header: "작성일자", format: "date", sortable: true },
    { key: "writeStatus", header: "작성구분", sortable: true },
  ],
  actions: ["delete", "add", "template", "excel"],
  labels: { template: "샘플 다운로드" },
  checkable: true,
  defaultSort: "writtenAt,desc",
  formFields: [
    { key: "projectId", label: "프로젝트명", type: "project", required: true },
    { key: "round", label: "차수", type: "number", required: true, defaultValue: 1, suffix: "차" },
    { key: "file", label: "회의록", type: "file", required: true, minFiles: 1 },
  ],
};
