import type { ScreenConfig } from "@/lib/list/types";
import { CODES } from "../codes";

/** 프로젝트에 묶인 안전보건 게시판 (본부·프로젝트 컬럼 있음) */
function projectBoard(menuCode: string, title: string): ScreenConfig {
  return {
    menuCode,
    title,
    resource: "boardPost",
    params: { boardCode: menuCode },
    filters: [
      { key: "hq", label: "본부", type: "select", options: CODES.HQ },
      { key: "projectCode", label: "프로젝트코드", type: "text" },
      { key: "projectName", label: "프로젝트명", type: "text" },
      { key: "title", label: "제목", type: "text" },
      { key: "teamName", label: "팀명/파트너사명", type: "text" },
      { key: "authorName", label: "등록자", type: "text" },
      { key: "createdAt", label: "등록일", type: "dateRange" },
    ],
    columns: [
      { key: "hq", header: "본부", sortable: true },
      { key: "projectCode", header: "프로젝트코드", sortable: true },
      { key: "projectName", header: "프로젝트명", sortable: true, align: "left" },
      { key: "title", header: "제목", sortable: true, link: true, align: "left" },
      { key: "authorName", header: "등록자", sortable: true },
      { key: "teamName", header: "팀명/파트너사명", sortable: true },
      { key: "createdAt", header: "등록일", format: "date", sortable: true },
    ],
    actions: ["write"],
    checkable: false,
    rowNumber: true,
    defaultSort: "createdAt,desc",
    submitMode: "save",
    formFields: [
      { key: "projectId", label: "프로젝트명", type: "project", required: true },
      { key: "title", label: "제목", type: "text", required: true, wide: true },
      { key: "content", label: "내용", type: "textarea", required: true },
      { key: "file", label: "첨부파일", type: "file" },
    ],
  };
}

/** 일반 게시판 (프로젝트 컬럼 없음) */
function generalBoard(menuCode: string, title: string, extra: Partial<ScreenConfig> = {}): ScreenConfig {
  return {
    menuCode,
    title,
    resource: "boardPost",
    params: { boardCode: menuCode },
    filters: [
      { key: "title", label: "제목", type: "text" },
      { key: "authorName", label: "등록자", type: "text" },
      { key: "teamName", label: "팀명/파트너사명", type: "text" },
      { key: "createdAt", label: "등록일", type: "dateRange" },
    ],
    columns: [
      { key: "title", header: "제목", sortable: true, link: true, align: "left" },
      { key: "authorName", header: "등록자", sortable: true },
      { key: "teamName", header: "팀명/파트너사명", sortable: true },
      { key: "createdAt", header: "등록일", format: "date", sortable: true },
    ],
    actions: ["write"],
    checkable: false,
    rowNumber: true,
    defaultSort: "createdAt,desc",
    submitMode: "save",
    formFields: [
      { key: "title", label: "제목", type: "text", required: true, wide: true },
      { key: "content", label: "내용", type: "textarea", required: true },
      { key: "file", label: "첨부파일", type: "file" },
    ],
    ...extra,
  };
}

export const BOARD_SCREENS: ScreenConfig[] = [
  projectBoard("W07S20", "안전보건관리 수행계획서"),
  projectBoard("W07S21", "작업계획서"),
  projectBoard("W07S23", "협의체 회의록"),
  projectBoard("W07S24", "사업장 합동안전점검"),
  projectBoard("W07S22", "안전점검의 날 행사"),
  projectBoard("W07S25", "산업안전보건관리비"),
  projectBoard("W07S27", "아차사고"),
  projectBoard("W07S26", "MSDS"),
  generalBoard("W12S01", "교육자료"),
  generalBoard("W10S13", "안전관리 공지사항"),
  generalBoard("W09S01", "공지사항"),
  projectBoard("W09S02", "프로젝트 게시판"),
  generalBoard("W09S03", "질문 게시판", {
    detailExtra: "answer",
    columns: [
      { key: "title", header: "제목", sortable: true, link: true, align: "left", badge: { whenKey: "answer", text: "답변완료", tone: "green" } },
      { key: "authorName", header: "등록자", sortable: true },
      { key: "teamName", header: "팀명/파트너사명", sortable: true },
      { key: "createdAt", header: "등록일", format: "date", sortable: true },
    ],
  }),
];
