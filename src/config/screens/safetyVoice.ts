import type { ScreenConfig } from "@/lib/list/types";
import { CODES, YN } from "../codes";

export const SINMUNGO_URL = `${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/sinmungo_m`;

export const safetyVoiceScreen: ScreenConfig = {
  menuCode: "W07S19",
  title: "안전신문고 관리",
  resource: "safetyVoice",
  approval: "voice",
  extraNotice: `※ 안전신문고 신고 URL : ${SINMUNGO_URL}`,
  filters: [
    { key: "hq", label: "본부", type: "select", options: CODES.HQ },
    { key: "location", label: "프로젝트 or 사업장 주소", type: "text" },
    { key: "title", label: "제목", type: "text" },
    { key: "stopWork", label: "작업중지여부", type: "select", options: YN },
    { key: "reportedAt", label: "신고일자", type: "dateRange" },
    { key: "reporter", label: "신고자", type: "text" },
    { key: "state", label: "상태구분", type: "select", options: CODES.VOICE_STATE },
    { key: "pmName", label: "PM명", type: "text" },
    { key: "actionStatus", label: "조치상태", type: "select", options: CODES.VOICE_ACTION },
  ],
  columns: [
    { key: "hq", header: "본부", sortable: true },
    { key: "location", header: "프로젝트 or 사업장 주소", sortable: true, align: "left" },
    { key: "title", header: "제목", sortable: true, link: true, align: "left", badge: { whenKey: "stopWork", equals: "Y", text: "작업중지", tone: "red" } },
    { key: "stopWork", header: "작업중지여부", sortable: true },
    { key: "reportedAt", header: "신고일시", format: "datetime", sortable: true },
    { key: "reporter", header: "신고자", sortable: true },
    { key: "state", header: "상태구분", sortable: true },
    { key: "pmName", header: "PM명", sortable: true },
    { key: "actionStatus", header: "조치상태", sortable: true },
  ],
  actions: ["delete", "excel"],
  checkable: true,
  defaultSort: "reportedAt,desc",
  submitMode: "save",
  formFields: [
    { key: "location", label: "프로젝트 or 사업장 주소", type: "text", required: true, wide: true },
    { key: "title", label: "제목", type: "text", required: true, wide: true },
    { key: "content", label: "내용", type: "textarea", required: true },
    { key: "stopWork", label: "작업중지여부", type: "select", options: YN, required: true },
    { key: "pmName", label: "PM명", type: "text" },
    { key: "photo", label: "사진", type: "file" },
  ],
};
