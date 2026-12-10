import type { ScreenConfig } from "@/lib/list/types";
import { projectScreen } from "./project";
import { siteScreen, workManagerScreen, ocrScreen, processCodeScreen } from "./site";

const ALL: ScreenConfig[] = [projectScreen, siteScreen, workManagerScreen, ocrScreen, processCodeScreen];

export const SCREENS: Record<string, ScreenConfig> = Object.fromEntries(ALL.map((s) => [s.menuCode, s]));

export function getScreen(code: string | null | undefined): ScreenConfig | null {
  return code && Object.prototype.hasOwnProperty.call(SCREENS, code) ? SCREENS[code] : null;
}
