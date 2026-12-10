export type Row = Record<string, unknown> & { id: number };

export type FilterField = {
  key: string;
  label: string;
  type: "text" | "select" | "dateRange";
  options?: readonly string[];
  /** 행 데이터의 비교 대상 키 (기본: key) */
  field?: string;
  /** select에서 '전체' 대신 쓸 라벨 */
  allLabel?: string;
  /** dateRange 기본값을 비워 둔다 (기본: 오늘-1 ~ 오늘+1) */
  noDefault?: boolean;
};

export type ColumnDef = {
  key: string;
  header: string;
  width?: number;
  sortable?: boolean;
  format?: "date" | "datetime" | "money" | "percent" | "number";
  /** 셀 클릭 시 상세로 이동 */
  link?: boolean;
  align?: "left" | "center" | "right";
  /** 셀 옆 뱃지: 행 값이 truthy면 표시 */
  badge?: { whenKey: string; equals?: unknown; text: string; tone: "red" | "green" | "blue" | "gray" };
};

export type Action = "delete" | "add" | "template" | "excel" | "setNoWork" | "write";

export type FormField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "radio" | "date" | "time" | "timeRange" | "number" | "file" | "project" | "site" | "partner";
  required?: boolean;
  options?: readonly string[];
  placeholder?: string;
  suffix?: string;
  /** file: 허용 확장자 */
  accept?: string;
  /** file: 최소 개수 */
  minFiles?: number;
  /** 다른 필드 값에 따라 활성화 */
  enabledWhen?: { key: string; startsWith: string };
  /** 화면에 보이지 않는 고정값 */
  hidden?: boolean;
  defaultValue?: string | number;
  /** timeRange: [시작 키, 종료 키] */
  keys?: [string, string];
  /** project: 선택 시 프로젝트 정보(본부·수행팀·BM·착공/준공일·금액·PM) 표시 */
  showInfo?: boolean;
  /** 화면 폭 전체 사용 */
  wide?: boolean;
};

export type ScreenConfig = {
  menuCode: string;
  title: string;
  resource: string;
  /** 서버 리소스 로더에 넘길 고정 인자 (예: boardCode, 평가 type) */
  params?: Record<string, string>;
  notice?: string;
  filters: FilterField[];
  columns: ColumnDef[];
  actions: Action[];
  checkable: boolean;
  formFields?: FormField[];
  /** 등록/저장 버튼 방식: write = 임시저장/작성완료, save = 저장 */
  submitMode?: "write" | "save";
  /** 기본 정렬 */
  defaultSort?: string;
  /** 행 강조 규칙 이름 (클라이언트에서 해석) */
  rowTone?: (row: Row) => "red" | undefined;
  /** 버튼 라벨 재정의 */
  labels?: Partial<Record<Action, string>>;
  /** 승인 워크플로 사용 여부 */
  approval?: "approval" | "quality" | "voice";
  /** 목록에서 행 번호 컬럼(No) 표시 */
  rowNumber?: boolean;
  /** 조회 전용(상세 이동 없음) */
  readOnly?: boolean;
  /** 서버에서 쓰는 양식 파일 이름 */
  templateFile?: string;
  /** 목록 위 추가 안내(링크 등) */
  extraNotice?: string;
  /** 상세 화면 추가 영역 */
  detailExtra?: "answer";
  /** 등록 화면 제목 */
  formTitle?: string;
};
