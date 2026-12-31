import enBundled from '@/lib/locales/public/en.json';
import jaBundled from '@/lib/locales/public/ja.json';
import { match } from 'ts-pattern';

/** locale に応じた同梱辞書を返す */
export function resolvePublicBundledTranslations(
  locale: string,
): Record<string, unknown> {
  return match(locale)
    .with('en', () => enBundled as Record<string, unknown>)
    .with('ja', () => jaBundled as Record<string, unknown>)
    .otherwise(() => jaBundled as Record<string, unknown>);
}
