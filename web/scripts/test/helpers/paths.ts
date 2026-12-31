import { join } from 'node:path';

/** web/ ルート（scripts/test/helpers から 3 階上） */
export const WEB_ROOT = join(import.meta.dirname, '..', '..', '..');

/** web/scripts/ */
export const SCRIPTS_DIR = join(WEB_ROOT, 'scripts');

/** web/scripts/test/fixtures/ 配下のパス */
export function testFixturesDir(...segments: string[]): string {
  return join(import.meta.dirname, '..', 'fixtures', ...segments);
}
