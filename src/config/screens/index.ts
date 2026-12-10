import type { ScreenConfig } from "@/lib/list/types";
import { projectScreen } from "./project";
import { riskFirstScreen, riskMomentScreen, riskRegularScreen, riskMeetingScreen } from "./risk";
import { dailySafetyScreen, safetyEducationScreen, workPermitScreen } from "./safetyDocs";
import { BOARD_SCREENS } from "./boards";
import { workSupportScreen } from "./workSupport";
import { safetyVoiceScreen } from "./safetyVoice";
import { qualitySubjectScreen, qualityHistoryScreen } from "./quality";
import { siteScreen, workManagerScreen, ocrScreen, processCodeScreen } from "./site";

const ALL: ScreenConfig[] = [projectScreen, siteScreen, workManagerScreen, ocrScreen, processCodeScreen,
  riskFirstScreen, riskMomentScreen, riskRegularScreen, riskMeetingScreen,
  dailySafetyScreen, safetyEducationScreen, workPermitScreen,
  ...BOARD_SCREENS,
  workSupportScreen,
  safetyVoiceScreen,
  qualitySubjectScreen,
  qualityHistoryScreen,
];

export const SCREENS: Record<string, ScreenConfig> = Object.fromEntries(ALL.map((s) => [s.menuCode, s]));

export function getScreen(code: string | null | undefined): ScreenConfig | null {
  return code && Object.prototype.hasOwnProperty.call(SCREENS, code) ? SCREENS[code] : null;
}
