/**
 * サーバーからクライアント関数を直接呼ぶ検査
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { findRscBoundaryViolations } from '../rscBoundary';

/**
 * 一時ソースを置く
 *
 * @param files 相対パスと内容
 */
function writeTree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'rsc-boundary-'));
  for (const [name, contents] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, contents);
  }
  return root;
}

describe('rsc boundary', () => {
  /** サーバーからの直接呼び出しを検出する */
  it('flags a server call to a client function', () => {
    const root = writeTree({
      'client.ts': `'use client';\nexport function ping(): string {\n  return 'ok';\n}\n`,
      'server.ts': `import { ping } from './client';\nexport function run(): string {\n  return ping();\n}\n`,
      'app/page.tsx': `import { run } from '../server';\nexport default function Page(): string {\n  return run();\n}\n`,
    });
    const violations = findRscBoundaryViolations(root);
    assert.equal(violations.length, 1);
    assert.equal(violations[0]?.name, 'ping');
  });

  /** クライアントコンポーネントの描画は許可する */
  it('allows rendering a client component', () => {
    const root = writeTree({
      'widget.tsx': `'use client';\nexport function Widget(): null {\n  return null;\n}\n`,
      'app/page.tsx': `import { Widget } from '../widget';\nexport default function Page(): null {\n  return <Widget />;\n}\n`,
    });
    assert.deepEqual(findRscBoundaryViolations(root), []);
  });

  /** クライアント境界の内側だけで使う呼び出しは対象外 */
  it('ignores calls that stay inside the client graph', () => {
    const root = writeTree({
      'client.ts': `'use client';\nexport function ping(): string {\n  return 'ok';\n}\n`,
      'helper.ts': `import { ping } from './client';\nexport function run(): string {\n  return ping();\n}\n`,
      'shell.tsx': `'use client';\nimport { run } from './helper';\nexport function Shell(): string {\n  return run();\n}\n`,
      'app/page.tsx': `import { Shell } from '../shell';\nexport default function Page(): null {\n  return <Shell />;\n}\n`,
    });
    assert.deepEqual(findRscBoundaryViolations(root), []);
  });
});
