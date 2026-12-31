/**
 * サーバーモジュールからクライアント関数を直接呼んでいないか検査する。
 */
import { resolve } from 'node:path';
import { findRscBoundaryViolations } from './rscBoundary';

const srcDir = resolve(import.meta.dirname, '../src');
const violations = findRscBoundaryViolations(srcDir);

for (const violation of violations) {
  const file = violation.file.slice(srcDir.length + 1);
  console.error(
    `${file}:${violation.line} ${violation.name} はクライアント関数です。サーバーから直接呼ばず、コンポーネントとして描画してください。`,
  );
}

if (violations.length > 0) {
  process.exit(1);
}

console.log('RSC boundary: ok');
