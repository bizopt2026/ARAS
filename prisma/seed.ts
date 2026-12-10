/**
 * 가상 시드 데이터. 원본의 프로젝트명·인명·파트너사명·주소를 쓰지 않는다.
 * 고정 난수(mulberry32)를 쓰므로 같은 날 다시 실행하면 같은 결과가 나온다.
 * 날짜는 실행일(또는 SEED_TODAY=YYYY-MM-DD) 기준 상대 날짜다(대시보드의 오늘/내일 데이터를 위해).
 */
import { PrismaClient } from "@prisma/client";
import { CODES } from "../src/config/codes";

const db = new PrismaClient();

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261210);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = process.env.SEED_TODAY ? new Date(process.env.SEED_TODAY + "T00:00:00") : new Date(new Date().toDateString());
const day = (offset: number) => {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + offset);
  return fmt(d);
};
const dt = (offset: number) => `${day(offset)} ${pad(int(8, 18))}:${pad(int(0, 5) * 10)}`;

export const STAFF_NAMES = [
  "홍길동", "김테스트", "이협력", "박안전", "최가상", "정샘플", "강예시", "조더미", "윤모의", "장시험",
  "임검증", "한임시", "오시범", "서연습", "신표본", "권목업", "황가정", "안예제", "송시안", "전초안",
];
const PARTNERS = ["가나테크", "다라건설", "마바전기", "사아통신", "자차엔지니어링", "카타설비", "파하네트웍스", "가온테스트", "나래샘플", "다온시험"];
const CITIES = [
  { city: "서울특별시 테스트구", lat: 37.5547, lng: 126.9707 },
  { city: "대전광역시 가상구", lat: 36.3504, lng: 127.3845 },
  { city: "부산광역시 샘플구", lat: 35.1796, lng: 129.0756 },
];
const WORK_NAMES = ["기지국 증설", "광케이블 포설", "전원설비 교체", "인빌딩 중계기 설치", "통신구 보수", "옥상 철탑 보강", "관로 신설", "국사 이전"];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export async function seed() {
  // 초기화 (자식 → 부모 순서)
  for (const m of [
    "attachment", "qualityEvaluation", "qualitySubject", "safetyVoice", "workSupportCheck", "boardPost", "workPermit",
    "safetyEducation", "dailySafetyReport", "riskMeeting", "riskAssessment", "ocrData", "processCode", "workTask",
    "site", "project", "user", "partner", "org",
  ] as const) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any)[m].deleteMany();
  }
  await db.$executeRawUnsafe("DELETE FROM sqlite_sequence").catch(() => {});

  const orgs: Awaited<ReturnType<typeof db.org.create>>[] = [];
  for (const name of CODES.HQ) orgs.push(await db.org.create({ data: { name } }));
  const partners: Awaited<ReturnType<typeof db.partner.create>>[] = [];
  for (const [i, name] of PARTNERS.entries())
    partners.push(await db.partner.create({ data: { name, bizNo: `000-${pad(10 + i)}-${String(10000 + i * 137).slice(0, 5)}` } }));

  // 사용자: 로그인 역할 4명 + PM/직원 + 파트너사 사용자
  const roleUsers = [
    { name: "홍길동", role: "ADMIN", team: "안전보건팀", orgId: orgs[4].id },
    { name: "김테스트", role: "PM", team: "무선구축1팀", orgId: orgs[0].id },
    { name: "이협력", role: "PARTNER", team: PARTNERS[0], partnerId: partners[0].id },
    { name: "박안전", role: "SAFETY", team: "안전보건실", orgId: orgs[4].id },
  ];
  for (const u of roleUsers) await db.user.create({ data: u });
  const pms = [await db.user.findFirstOrThrow({ where: { name: "김테스트" } })];
  for (const name of STAFF_NAMES.slice(4, 12)) {
    const org = pick(orgs.slice(0, 3));
    pms.push(await db.user.create({ data: { name, role: "PM", team: `${pick(["무선", "유선", "전원", "구축"])}${int(1, 3)}팀`, orgId: org.id } }));
  }
  for (const name of STAFF_NAMES.slice(12)) {
    const p = pick(partners);
    await db.user.create({ data: { name, role: "PARTNER", team: p.name, partnerId: p.id } });
  }

  // 프로젝트 36건
  const projects: Awaited<ReturnType<typeof db.project.create>>[] = [];
  for (let i = 0; i < 36; i++) {
    const bm = CODES.BM[i % CODES.BM.length];
    const org = orgs[i % 3];
    const pm = pms[i % pms.length];
    const startOffset = int(-200, 20);
    const status = i < 4 ? "수주 전" : i < 30 ? "수주/수행" : i < 34 ? "완료/하자보수" : "WBS 마감";
    projects.push(
      await db.project.create({
        data: {
          code: `TP-2026-${String(i + 1).padStart(3, "0")}`,
          name: `테스트 ${bm} ${pick(WORK_NAMES)}공사_${LETTERS[i % 26]}${i >= 26 ? i - 25 : ""}`,
          status,
          bm,
          area: pick(CODES.AREA),
          orgId: org.id,
          dept: pm.team,
          pmId: pm.id,
          salesDept: `${pick(["수도권", "중부", "남부"])}영업팀`,
          salesRep: pick(STAFF_NAMES.slice(8, 16)),
          startDate: day(startOffset),
          endDate: day(startOffset + int(60, 300)),
          amount: int(5, 900) * 1_000_000,
          pimsRate: int(0, 100),
          isQualityTarget: i % 3 === 0 ? "Y" : "N",
          isRiskTarget: i % 7 === 6 ? "N" : "Y",
          highRisk: i % 5 === 0 ? "Y" : i % 5 === 1 ? null : "N",
          highRiskWork: i % 5 === 0 ? pick(CODES.PERMIT_WORK) : "",
          workers: int(3, 60),
          createdAt: day(startOffset - 10),
          createdBy: "홍길동",
          updatedAt: day(startOffset - 5),
          updatedBy: "홍길동",
        },
      }),
    );
  }

  // 사업장: 처음 4개 프로젝트(수주 전)는 미배치, 나머지 2~3개
  const sites: Awaited<ReturnType<typeof db.site.create>>[] = [];
  for (const p of projects.slice(4)) {
    const n = p.id % 3 === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const c = CITIES[(p.id + k) % 3];
      const status = p.status === "완료/하자보수" ? "공사후" : p.startDate > day(0) ? "공사전" : pick(["공사중", "공사중", "공사전", "공사후"]);
      sites.push(
        await db.site.create({
          data: {
            projectId: p.id,
            name: `${p.code} ${k + 1}사업장`,
            address: `${c.city} 가상로 ${int(1, 300)}`,
            lat: +(c.lat + (rnd() - 0.5) * 0.12).toFixed(5),
            lng: +(c.lng + (rnd() - 0.5) * 0.12).toFixed(5),
            contractStart: p.startDate,
            contractEnd: p.endDate,
            status,
            createdAt: day(int(-60, 0)),
          },
        }),
      );
    }
  }
  const projectOf = (projectId: number) => projects.find((p) => p.id === projectId)!;

  for (const [i, s] of sites.entries()) {
    const p = projectOf(s.projectId);
    await db.workTask.create({
      data: {
        projectId: p.id, siteId: s.id, taskName: `국소-${pad(i + 1)}`, commonWork: pick(["안전교육", "자재반입", "장비점검", "-"]),
        agent: pick(STAFF_NAMES.slice(12)), workers: int(2, 20), contractStart: s.contractStart, contractEnd: s.contractEnd,
        partners: [pick(PARTNERS), pick(PARTNERS)].filter((v, j, a) => a.indexOf(v) === j).join(", "),
        createdAt: day(int(-30, 1)), createdBy: pick(STAFF_NAMES.slice(4, 12)),
      },
    });
    await db.ocrData.create({
      data: {
        projectId: p.id, siteId: s.id, taskName: `국소-${pad(i + 1)}`, category: CODES.OCR_TYPE[i % 5],
        data: `TEST-${String(100000 + i * 7919).slice(-6)}`, createdAt: day(int(-30, 1)), createdBy: pick(STAFF_NAMES.slice(12)),
      },
    });
  }

  for (const p of projects.slice(4, 16)) {
    for (const [j, major] of ["토목", "통신", "전기"].entries()) {
      for (let k = 1; k <= 2; k++) await db.processCode.create({ data: { projectId: p.id, major, minor: `${major} 세부공정 ${k}`, sort: j * 10 + k } });
    }
  }

  // 위험성평가: 최초(일부 프로젝트만 등록), 수시·정기
  const riskTargets = projects.filter((p) => p.isRiskTarget === "Y" && p.status !== "수주 전");
  for (const [i, p] of riskTargets.entries()) {
    if (i % 4 !== 3) {
      await db.riskAssessment.create({
        data: { type: "FIRST", projectId: p.id, round: 1, writeStatus: i % 5 === 0 ? "임시저장" : "작성완료", createdBy: pick(STAFF_NAMES.slice(12)), createdAt: day(int(-60, 0)) },
      });
    }
    for (let r = 1; r <= 2; r++) {
      for (const type of ["MOMENT", "REGULAR"]) {
        await db.riskAssessment.create({
          data: {
            type, projectId: p.id, partnerId: pick(partners).id, round: r,
            writeStatus: r === 2 && i % 3 === 0 ? "임시저장" : "작성완료",
            approvalStatus: pick(["요청", "승인", "반려", "승인"]),
            createdBy: pick(STAFF_NAMES.slice(12)), createdAt: day(int(-60, 0)),
          },
        });
      }
    }
    await db.riskMeeting.create({
      data: { projectId: p.id, round: 1, writer: pick(STAFF_NAMES.slice(4, 12)), writtenAt: day(int(-30, 0)), writeStatus: pick(["임시저장", "작성완료", "작성완료"]) },
    });
  }

  // 일일안전활동보고: 공사중 사업장의 어제·오늘·내일
  const active = sites.filter((s) => s.status === "공사중");
  for (const [i, s] of active.entries()) {
    for (const off of [-1, 0, 1]) {
      const done = off < 0 || (off === 0 && i % 3 !== 0);
      await db.dailySafetyReport.create({
        data: {
          projectId: s.projectId, siteId: s.id, partnerId: partners[i % partners.length].id, writer: STAFF_NAMES[12 + (i % 8)],
          workDate: day(off), hasWork: off === 1 && i % 4 === 0 ? "작업없음" : "작업있음",
          written: done ? "Y" : "N", writeStatus: done ? "작성완료" : "임시저장",
          approvalStatus: done ? pick(["요청", "승인"]) : null,
        },
      });
    }
  }

  for (let i = 0; i < 30; i++) {
    const s = sites[i % sites.length];
    const eduType = CODES.EDU_TYPE[i % CODES.EDU_TYPE.length];
    await db.safetyEducation.create({
      data: {
        projectId: s.projectId, siteId: s.id, partnerId: partners[i % 10].id, eduType,
        specialWork: eduType.startsWith("특별") ? pick(CODES.SPECIAL_EDU_WORK) : "",
        eduDate: day(int(-40, 0)), startTime: "09:00", endTime: pick(["10:00", "11:00", "13:00"]),
        educator: pick(STAFF_NAMES.slice(4, 12)), targetCount: int(5, 20), attendCount: int(3, 5) + 2,
        mainContent: "테스트용 교육 내용", extraContent: "보호구 착용 점검", writeStatus: i % 4 === 0 ? "임시저장" : "작성완료",
        approvalStatus: i % 4 === 0 ? null : pick(["요청", "승인", "반려"]), createdAt: day(int(-40, 0)),
      },
    });
    await db.workPermit.create({
      data: {
        projectId: s.projectId, partnerId: partners[(i + 3) % 10].id, workType: CODES.PERMIT_WORK[i % 7], workDate: day(int(-20, 5)),
        place: `${projectOf(s.projectId).code} ${pick(["옥상", "지하 통신구", "철탑", "기계실"])}`,
        writeStatus: i % 5 === 0 ? "임시저장" : "작성완료", approvalStatus: i % 5 === 0 ? null : pick(["요청", "승인", "반려"]),
      },
    });
  }

  // 게시판 13종 각 4건 이상 (안전보건 게시판은 프로젝트 연결)
  const BOARDS = ["W07S20", "W07S21", "W07S23", "W07S24", "W07S22", "W07S25", "W07S27", "W07S26", "W12S01", "W10S13", "W09S01", "W09S02", "W09S03"];
  const generalBoards = ["W12S01", "W10S13", "W09S01", "W09S03"];
  let postNo = 0;
  for (const code of BOARDS) {
    for (let k = 1; k <= 4; k++) {
      const p = pick(projects);
      const author = pick(STAFF_NAMES);
      postNo++;
      await db.boardPost.create({
        data: {
          boardCode: code, projectId: generalBoards.includes(code) ? null : p.id, title: `[테스트] ${code} 게시글 ${k}`,
          content: `테스트용 본문입니다. (${postNo})`, authorName: author, teamName: pick(PARTNERS), createdAt: dt(-postNo),
          answer: code === "W09S03" && k % 2 === 0 ? "테스트 답변입니다." : null, answeredAt: code === "W09S03" && k % 2 === 0 ? dt(0) : null,
          answeredBy: code === "W09S03" && k % 2 === 0 ? "홍길동" : null,
        },
      });
    }
  }

  for (const [i, p] of projects.slice(4, 28).entries()) {
    const done = i % 3 !== 0;
    await db.workSupportCheck.create({
      data: {
        projectId: p.id, inspector1: pick(STAFF_NAMES.slice(0, 6)), inspector2: pick(STAFF_NAMES.slice(6, 12)), confirmer: "박안전",
        checkDate: day(int(-30, 0)), confirmDate: done && i % 2 === 0 ? day(int(-5, 0)) : "", status: done ? "점검완료" : "임시저장",
        confirmStatus: done && i % 2 === 0 ? "확인" : "미확인",
      },
    });
  }

  for (let i = 0; i < 24; i++) {
    const s = sites[(i * 3) % sites.length];
    const p = projectOf(s.projectId);
    const state = i % 4 === 0 ? "신고" : "접수";
    const action = state === "신고" ? "" : CODES.VOICE_ACTION[i % 3];
    await db.safetyVoice.create({
      data: {
        projectId: p.id, siteId: s.id, location: `${p.name} / ${s.address}`, title: `[테스트] ${pick(["안전난간 미설치", "보호구 미착용", "자재 적치 불량", "개구부 덮개 없음"])}`,
        content: "테스트용 신고 내용입니다.", stopWork: i % 5 === 0 ? "Y" : "N", reportedAt: dt(-i), reporter: i % 2 ? "익명" : pick(STAFF_NAMES.slice(12)),
        state, pmName: state === "접수" ? pms[i % pms.length].name : "", actionStatus: action,
      },
    });
  }

  for (let i = 0; i < 24; i++) {
    const p = projects[(i + 4) % projects.length];
    await db.qualitySubject.create({ data: { projectId: p.id, partnerId: partners[i % 10].id, contractNo: `TC-${2026}${String(i + 1).padStart(4, "0")}`, contractName: `${p.name} 하도급 계약` } });
    const status = CODES.QUALITY_STATUS[i % 4];
    const si = CODES.QUALITY_STATUS.indexOf(status);
    await db.qualityEvaluation.create({
      data: {
        projectId: p.id, partnerId: partners[i % 10].id, field: CODES.QUALITY_FIELD[i % 4], inspector: pick(STAFF_NAMES.slice(0, 8)),
        inspectedAt: dt(-i - 1), inspectee: pick(STAFF_NAMES.slice(12)), inspecteeConfirmedAt: si >= 2 ? dt(-i) : "",
        confirmer: "박안전", confirmerConfirmedAt: si >= 3 ? dt(0) : "", status,
      },
    });
  }
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seed()
    .then(() => console.log("seed done"))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => db.$disconnect());
}
