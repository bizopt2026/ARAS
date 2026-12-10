// 사이드바 메뉴 트리 (부록 A-1). (구) 레거시 메뉴 4개는 제외.
export type MenuNode = {
  code: string;
  label: string;
  href?: string;
  external?: boolean; // 외부 시스템 링크(테스트에선 비활성)
  children?: MenuNode[];
};

export const MENU: MenuNode[] = [
  { code: "USER", label: "{name}님", href: "/user" },
  { code: "PIMS", label: "PiMS", external: true },
  { code: "MAP", label: "지도", href: "/map" },
  {
    code: "PROJECT",
    label: "프로젝트관리",
    children: [{ code: "W02S01", label: "프로젝트관리", href: "/project/list/W02S01" }],
  },
  {
    code: "SITE",
    label: "현장관리",
    children: [
      { code: "W06S04", label: "현장정보", href: "/site/list" },
      { code: "W06S01", label: "현장관리", href: "/work/manager/list" },
      { code: "W06S02", label: "공정분류설정", href: "/work/code/list" },
      { code: "W06S03", label: "OCR데이터관리", href: "/work/ocr/list" },
    ],
  },
  {
    code: "SAFETY",
    label: "안전보건관리",
    children: [
      { code: "W07S20", label: "안전보건관리 수행계획서", href: "/safety/W07S20" },
      { code: "W07S04", label: "최초 위험성평가표 관리", href: "/safety/W07S04" },
      { code: "W07S05", label: "수시 위험성평가표 관리", href: "/safety/W07S05" },
      { code: "W07S06", label: "정기 위험성평가표 관리", href: "/safety/W07S06" },
      { code: "W07S12", label: "위험성평가표 회의 관리", href: "/safety/W07S12" },
      { code: "W07S08", label: "일일안전 활동보고 관리", href: "/safety/W07S08" },
      { code: "W07S16", label: "안전보건교육 일지 관리", href: "/safety/W07S16" },
      { code: "W07S18", label: "작업허가서 관리", href: "/safety/W07S18" },
      { code: "W07S21", label: "작업계획서", href: "/safety/W07S21" },
      { code: "W07S23", label: "협의체 회의록", href: "/safety/W07S23" },
      { code: "W07S24", label: "사업장 합동안전점검", href: "/safety/W07S24" },
      { code: "W07S22", label: "안전점검의 날 행사", href: "/safety/W07S22" },
      { code: "W07S25", label: "산업안전보건관리비", href: "/safety/W07S25" },
      { code: "W07S09", label: "현장지원점검 관리", href: "/safety/W07S09" },
    ],
  },
  {
    code: "EDU",
    label: "교육자료",
    children: [{ code: "W12S01", label: "교육자료", href: "/danger/board/list" }],
  },
  {
    code: "SBOARD",
    label: "안전관리 게시판",
    children: [
      { code: "W10S13", label: "안전관리 공지사항", href: "/safety/W10S13" },
      { code: "W07S19", label: "안전신문고 관리", href: "/safety/W07S19" },
      { code: "W07S27", label: "아차사고", href: "/safety/W07S27" },
      { code: "W07S26", label: "MSDS", href: "/safety/W07S26" },
    ],
  },
  {
    code: "QUALITY",
    label: "수행품질평가",
    children: [
      { code: "W05S06", label: "품질평가대상조회", href: "/quality/W05S06" },
      { code: "W05S10", label: "품질평가/이력 관리", href: "/quality/W05S10" },
    ],
  },
  {
    code: "BOARD",
    label: "게시판",
    children: [
      { code: "W09S01", label: "공지사항", href: "/board/W09S01" },
      { code: "W09S02", label: "프로젝트 게시판", href: "/board/W09S02" },
      { code: "W09S03", label: "질문 게시판", href: "/board/W09S03" },
    ],
  },
];

/** 2단계 메뉴 전체(메뉴코드 → 노드) */
export const LEAF_MENUS: MenuNode[] = MENU.flatMap((m) => m.children ?? []);

export function findMenuByCode(code: string): MenuNode | undefined {
  return LEAF_MENUS.find((m) => m.code === code);
}

/** 경로(/a/b)가 어떤 2단계 메뉴의 href와 같거나 그 하위이면 해당 메뉴 */
export function findMenuByPath(path: string): MenuNode | undefined {
  return LEAF_MENUS.filter((m) => m.href && (path === m.href || path.startsWith(m.href + "/"))).sort(
    (a, b) => b.href!.length - a.href!.length,
  )[0];
}
