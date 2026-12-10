import type { ScreenConfig } from "@/lib/list/types";

// 화면별 설정은 Task 3~9에서 추가한다.
const ALL: ScreenConfig[] = [];

export const SCREENS: Record<string, ScreenConfig> = Object.fromEntries(ALL.map((s) => [s.menuCode, s]));

export function getScreen(code: string | null | undefined): ScreenConfig | null {
  return code && Object.prototype.hasOwnProperty.call(SCREENS, code) ? SCREENS[code] : null;
}
