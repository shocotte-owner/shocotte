import { apiGet } from '@/lib/browserClient/http';

/** テーマ反映の進行状態 */
export type ThemeReflectPhase = 'idle' | 'running' | 'success' | 'failed';

/** テーマ反映の起動契機 */
export type ThemeReflectTrigger = 'delete' | 'import' | 'manual';

/** GET /api/admin/settings/theme-reflect の応答 */
export interface ThemeReflectStatus {
  phase: ThemeReflectPhase;
  trigger: ThemeReflectTrigger | null;
  operatorMessage: string;
  operatorMessageKey: string;
  failedStep: 'build' | 'switch' | 'restart' | null;
  output: string;
  startedAt: string | null;
  finishedAt: string | null;
}

/**
 * テーマ反映状態 API を呼び出す
 */
export async function fetchThemeReflectStatus(): Promise<ThemeReflectStatus> {
  return await apiGet<ThemeReflectStatus>('/admin/settings/theme-reflect');
}
