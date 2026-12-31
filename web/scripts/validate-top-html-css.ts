import { readFileSync } from 'node:fs';
import {
  type TopHtmlCssFragment,
  validateTopHtmlCssFragments,
} from './top-html-css';

/** 標準入力の TOP HTML 断片を検証して不足 class を JSON で返す */
async function main(): Promise<void> {
  const input: unknown = JSON.parse(readFileSync(0, 'utf8'));
  if (
    input === null ||
    typeof input !== 'object' ||
    !('slug' in input) ||
    typeof input.slug !== 'string' ||
    !('fragments' in input) ||
    !Array.isArray(input.fragments) ||
    !input.fragments.every(isTopHtmlCssFragment)
  ) {
    throw new Error('Invalid TOP HTML validation input');
  }

  const violations = await validateTopHtmlCssFragments(
    process.cwd(),
    input.slug,
    input.fragments,
  );
  process.stdout.write(JSON.stringify({ violations }));
}

/**
 * CLI 入力の断片形か
 *
 * @param value 候補
 */
function isTopHtmlCssFragment(value: unknown): value is TopHtmlCssFragment {
  return (
    value !== null &&
    typeof value === 'object' &&
    'sectionId' in value &&
    typeof value.sectionId === 'string' &&
    value.sectionId !== '' &&
    'locale' in value &&
    typeof value.locale === 'string' &&
    value.locale !== '' &&
    'html' in value &&
    typeof value.html === 'string'
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
