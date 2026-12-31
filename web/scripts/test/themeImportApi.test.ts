import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiClientError } from '@/lib/apiClientError';
import {
  isThemeImportResultPayload,
  parseThemeImportResponse,
} from '@/lib/themeImportApi';

describe('themeImportApi', () => {
  /** CLI 失敗（422）でも violations / output を返す */
  it('parseThemeImportResponse returns CLI failure payload on 422', () => {
    const payload = {
      success: false,
      exitCode: 1,
      output: 'error: lint failed',
      violations: ['lint failed'],
      writtenPaths: [],
    };

    const result = parseThemeImportResponse(
      { ok: false, status: 422 },
      payload,
    );

    assert.equal(result.success, false);
    assert.deepEqual(result.violations, ['lint failed']);
    assert.equal(result.output, 'error: lint failed');
  });

  /** Laravel バリデーション 422 は従来どおり throw */
  it('parseThemeImportResponse throws for validation errors', () => {
    assert.throws(
      () =>
        parseThemeImportResponse(
          { ok: false, status: 422 },
          {
            message: 'The slug field is invalid.',
            errors: { slug: ['invalid slug'] },
          },
        ),
      (err: unknown) => {
        assert.ok(err instanceof ApiClientError);
        assert.equal(err.status, 422);
        assert.equal(err.message, 'invalid slug');

        return true;
      },
    );
  });

  /** payload 判定 */
  it('isThemeImportResultPayload requires CLI result shape', () => {
    assert.equal(
      isThemeImportResultPayload({
        success: false,
        exitCode: 1,
        output: '',
        violations: [],
        writtenPaths: [],
        fallbackPages: ['home'],
      }),
      true,
    );
    assert.equal(
      isThemeImportResultPayload({
        message: 'validation',
        errors: { slug: ['x'] },
      }),
      false,
    );
  });

  /** fallbackPages は省略時も受理し空配列に正規化する */
  it('parseThemeImportResponse normalizes missing fallbackPages', () => {
    const result = parseThemeImportResponse(
      { ok: true, status: 200 },
      {
        success: true,
        exitCode: 0,
        output: '',
        violations: [],
        writtenPaths: [],
      },
    );

    assert.deepEqual(result.fallbackPages, []);
  });

  /** warnings は省略時も受理し空配列に正規化する */
  it('parseThemeImportResponse normalizes missing warnings', () => {
    const result = parseThemeImportResponse(
      { ok: true, status: 200 },
      {
        success: true,
        exitCode: 0,
        output: '',
        violations: [],
        writtenPaths: [],
      },
    );

    assert.deepEqual(result.warnings, []);
  });
});
