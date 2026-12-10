import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { fmtDate, fmtDateTime, addDays } from "@/lib/format";
import type { Row } from "@/lib/list/types";
import type { Role } from "@/lib/auth";
import { lookups } from "./lookups";

export type Ctx = { role: Role; userName: string; userTeam: string; params: Record<string, string> };

export type ResourceDef = {
  /** Prisma 모델 이름(delegate 키) */
  model: string;
  /** 평탄화된 목록 행 */
  list(ctx: Ctx): Promise<Row[]>;
  /** 승인 워크플로 대상 여부 */
  approval?: boolean;
  /** 생성 시 서버가 채우는 값 */
  onCreate?(data: Record<string, unknown>, ctx: Ctx): Record<string, unknown>;
  /** 목록 id → 실제 레코드 id 변환 (최초 위험성평가처럼 가상 행일 때) */
  resolveId?(id: number, ctx: Ctx): Promise<number | null>;
  /** 쓰기 금지 필드(상태 전이는 전용 API로만) */
  readonlyFields?: string[];
  /** 화면 범위 조건: 이 조건 밖의 레코드는 수정·삭제·전이 불가 */
  scope?(ctx: Ctx): Record<string, unknown>;
};

const now = () => fmtDateTime(new Date());
const today = () => fmtDate(new Date());

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const delegate = (model: string) => (db as any)[model];

const PROTECTED = ["id", "approvalStatus"];

/** 모델 스칼라 필드만 남기고 타입을 맞춘다. */
export function sanitize(model: string, body: Record<string, unknown>, extraReadonly: string[] = []): Record<string, unknown> {
  const m = Prisma.dmmf.datamodel.models.find((x) => x.name.toLowerCase() === model.toLowerCase());
  if (!m) throw new Error("unknown model");
  const out: Record<string, unknown> = {};
  for (const f of m.fields) {
    if (f.kind !== "scalar" || PROTECTED.includes(f.name) || extraReadonly.includes(f.name) || !(f.name in body)) continue;
    const v = body[f.name];
    if (f.type === "Int") {
      if (v === "" || v === null) {
        if (!f.isRequired) out[f.name] = null;
        continue;
      }
      const n = Number(v);
      if (Number.isFinite(n)) out[f.name] = Math.trunc(n);
    } else if (f.type === "Float") {
      const n = Number(v);
      if (Number.isFinite(n)) out[f.name] = n;
    } else if (f.type === "String") {
      out[f.name] = v === null && !f.isRequired ? null : String(v ?? "");
    }
  }
  return out;
}

export const RESOURCES: Record<string, ResourceDef> = {
  project: {
    model: "project",
    async list() {
      const L = await lookups();
      return L.projects.map((p) => ({
        ...p,
        ...L.proj(p.id),
        siteAssigned: (L.siteCount.get(p.id) ?? 0) > 0 ? "O" : "X",
        highRisk: p.highRisk ?? "",
        highRiskLabel: p.highRisk === "Y" ? "고위험" : p.highRisk === "N" ? "일반" : "미선정",
        isHighRisk: p.highRisk === "Y",
      }));
    },
  },

  site: {
    model: "site",
    async list() {
      const L = await lookups();
      return L.sites.map((s) => ({ ...s, ...L.proj(s.projectId), contract: `${s.contractStart} ~ ${s.contractEnd}` }));
    },
    onCreate: (d) => ({ ...d, createdAt: today(), lat: d.lat ?? 37.5547, lng: d.lng ?? 126.9707, status: d.status || "공사전" }),
  },

  workTask: {
    model: "workTask",
    async list() {
      const L = await lookups();
      return (await db.workTask.findMany()).map((w) => ({
        ...w,
        ...L.proj(w.projectId),
        siteName: L.siteById.get(w.siteId)?.name ?? "",
        contract: `${w.contractStart} ~ ${w.contractEnd}`,
      }));
    },
    onCreate: (d, c) => ({ ...d, createdAt: today(), createdBy: c.userName }),
  },

  ocrData: {
    model: "ocrData",
    async list() {
      const L = await lookups();
      return (await db.ocrData.findMany()).map((o) => ({ ...o, ...L.proj(o.projectId), siteName: L.siteById.get(o.siteId)?.name ?? "" }));
    },
    onCreate: (d, c) => ({ ...d, createdAt: today(), createdBy: c.userName }),
  },

  /** 최초 위험성평가: 대상 프로젝트마다 한 행(등록/미등록). 행 id = 프로젝트 id */
  riskFirst: {
    model: "riskAssessment",
    async list() {
      const L = await lookups();
      const firsts = await db.riskAssessment.findMany({ where: { type: "FIRST" } });
      const byProject = new Map(firsts.map((f) => [f.projectId, f]));
      const limit = fmtDate(addDays(new Date(), -7));
      return L.projects
        .filter((p) => p.isRiskTarget === "Y" && p.status !== "수주 전")
        .map((p) => {
          const f = byProject.get(p.id);
          return {
            id: p.id,
            realId: f?.id ?? null,
            projectId: p.id,
            ...L.proj(p.id),
            registered: f ? "등록" : "미등록",
            createdBy: f?.createdBy ?? "",
            createdAt: f?.createdAt ?? "",
            writeStatus: f?.writeStatus ?? "",
            /** 착공일 + 7일이 지났는데 미등록 */
            overdue: !f && p.startDate < limit,
          };
        });
    },
    async resolveId(projectId) {
      const f = await db.riskAssessment.findFirst({ where: { type: "FIRST", projectId } });
      return f?.id ?? null;
    },
    onCreate: (d, c) => ({ ...d, type: "FIRST", round: 1, createdAt: today(), createdBy: c.userName }),
    readonlyFields: ["type"],
    scope: () => ({ type: "FIRST" }),
  },

  riskAssessment: {
    model: "riskAssessment",
    approval: true,
    async list(ctx) {
      const L = await lookups();
      const rows = await db.riskAssessment.findMany({ where: { type: ctx.params.type ?? "MOMENT" } });
      return rows.map((r) => ({ ...r, ...L.proj(r.projectId), partnerName: r.partnerId ? L.partnerById.get(r.partnerId)?.name ?? "" : "" }));
    },
    onCreate: (d, c) => ({ ...d, type: c.params.type ?? "MOMENT", createdAt: today(), createdBy: c.userName }),
    readonlyFields: ["type"],
    scope: (c) => ({ type: c.params.type ?? "MOMENT" }),
  },

  riskMeeting: {
    model: "riskMeeting",
    async list() {
      const L = await lookups();
      return (await db.riskMeeting.findMany()).map((r) => ({ ...r, ...L.proj(r.projectId) }));
    },
    onCreate: (d, c) => ({ ...d, writer: c.userName, writtenAt: today() }),
  },

  dailySafetyReport: {
    model: "dailySafetyReport",
    approval: true,
    async list() {
      const L = await lookups();
      return (await db.dailySafetyReport.findMany()).map((r) => {
        const writer = L.users.find((u) => u.name === r.writer);
        return {
          ...r,
          ...L.proj(r.projectId),
          partnerName: L.partnerById.get(r.partnerId)?.name ?? "",
          siteName: L.siteById.get(r.siteId)?.name ?? "",
          writerLabel: writer ? `${r.writer}(${writer.team})` : r.writer,
          pmApproval: r.approvalStatus ?? "",
        };
      });
    },
    onCreate: (d, c) => ({ ...d, writer: c.userName, written: d.writeStatus === "작성완료" ? "Y" : "N" }),
    readonlyFields: ["writer", "written"],
  },

  safetyEducation: {
    model: "safetyEducation",
    approval: true,
    async list() {
      const L = await lookups();
      return (await db.safetyEducation.findMany()).map((r) => ({
        ...r,
        ...L.proj(r.projectId),
        partnerName: L.partnerById.get(r.partnerId)?.name ?? "",
        siteName: L.siteById.get(r.siteId)?.name ?? "",
      }));
    },
    onCreate: (d) => ({ ...d, createdAt: today() }),
  },

  workPermit: {
    model: "workPermit",
    approval: true,
    async list() {
      const L = await lookups();
      return (await db.workPermit.findMany()).map((r) => ({ ...r, ...L.proj(r.projectId), partnerName: L.partnerById.get(r.partnerId)?.name ?? "" }));
    },
  },

  boardPost: {
    model: "boardPost",
    async list(ctx) {
      const L = await lookups();
      const rows = await db.boardPost.findMany({ where: { boardCode: ctx.params.boardCode ?? "" } });
      return rows.map((r) => ({ ...r, ...L.proj(r.projectId) }));
    },
    onCreate: (d, c) => ({ ...d, boardCode: c.params.boardCode, authorName: c.userName, teamName: c.userTeam, createdAt: now() }),
    readonlyFields: ["boardCode", "answer", "answeredAt", "answeredBy", "authorName", "createdAt"],
    scope: (c) => ({ boardCode: c.params.boardCode ?? "" }),
  },

  workSupportCheck: {
    model: "workSupportCheck",
    async list() {
      const L = await lookups();
      return (await db.workSupportCheck.findMany()).map((r) => {
        const p = L.proj(r.projectId);
        return { ...r, ...p, isHighRisk: p.highRisk === "Y", inspectors: `${r.inspector1} ${r.inspector2}` };
      });
    },
    onCreate: (d) => ({ ...d, confirmStatus: "미확인", confirmDate: "" }),
    readonlyFields: ["confirmStatus", "confirmDate"],
  },

  safetyVoice: {
    model: "safetyVoice",
    async list() {
      const L = await lookups();
      return (await db.safetyVoice.findMany()).map((r) => ({ ...r, hq: L.proj(r.projectId).hq, stopWorkBadge: r.stopWork === "Y" }));
    },
    readonlyFields: ["state", "actionStatus", "reportedAt", "reporter"],
  },

  qualitySubject: {
    model: "qualitySubject",
    async list() {
      const L = await lookups();
      return (await db.qualitySubject.findMany()).map((r) => {
        const pa = L.partnerById.get(r.partnerId);
        return { ...r, ...L.proj(r.projectId), partnerName: pa?.name ?? "", bizNo: pa?.bizNo ?? "" };
      });
    },
  },

  qualityEvaluation: {
    model: "qualityEvaluation",
    async list() {
      const L = await lookups();
      return (await db.qualityEvaluation.findMany()).map((r) => ({ ...r, ...L.proj(r.projectId), partnerName: L.partnerById.get(r.partnerId)?.name ?? "" }));
    },
    onCreate: (d, c) => ({ ...d, inspector: d.inspector || c.userName, inspectedAt: d.inspectedAt || now(), status: "임시저장" }),
    readonlyFields: ["status", "inspecteeConfirmedAt", "confirmerConfirmedAt"],
  },
};

export function getResource(name: string): ResourceDef | null {
  return Object.prototype.hasOwnProperty.call(RESOURCES, name) ? RESOURCES[name] : null;
}
