import type { SettingRow } from '@/components/admin/SettingFieldControl';
import {
  adminLoginConfirmKind,
  adminLoginDraft,
  viewAfterConfirmResponse,
} from '@/lib/adminLoginSettingsChange';
import { adminQrMarkup } from '@/lib/adminQrMarkup';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** テスト用の設定行 */
function row(key: string, value: string): SettingRow {
  return { key, value, publicVisible: false, type: 'text' };
}

describe('adminLoginSettingsChange', () => {
  /** サイト名だけの保存では確認しない */
  it('skips confirmation when auth values are unchanged', () => {
    const saved = adminLoginDraft([
      row('adminTwoFactorEnabled', '0'),
      row('adminTwoFactorMethod', 'totp'),
    ]);
    assert.equal(adminLoginConfirmKind(saved, saved), 'none');
  });

  /** OFF にするときは再認証だけで、変更先確認は要らない */
  it('asks for reauth when turning verification off', () => {
    const kind = adminLoginConfirmKind(
      { enabled: '1', method: 'totp' },
      { enabled: '0', method: 'totp' },
    );
    assert.equal(kind, 'reauth');
  });

  /** ON と方式変更は変更先の確認へ進む */
  it('asks for destination confirmation when turning on or changing method', () => {
    assert.equal(
      adminLoginConfirmKind(
        { enabled: '0', method: 'totp' },
        { enabled: '1', method: 'email' },
      ),
      'destination',
    );
    assert.equal(
      adminLoginConfirmKind(
        { enabled: '1', method: 'totp' },
        { enabled: '1', method: 'email' },
      ),
      'destination',
    );
  });

  /** 再認証の完了は画面を進めず、コード要求は入力へ進む */
  it('maps confirmation responses onto the next step', () => {
    assert.equal(
      viewAfterConfirmResponse({ status: 'reauthenticated' }, 'reauth'),
      null,
    );
    assert.equal(
      viewAfterConfirmResponse(
        { status: 'codeRequired', maskedDestination: 'a***@example.com' },
        'reauth',
      )?.phase,
      'reauth-code',
    );
    assert.equal(
      viewAfterConfirmResponse(
        { status: 'enrollment', manualKey: 'ABC' },
        'destination',
      )?.manualKey,
      'ABC',
    );
    assert.equal(
      viewAfterConfirmResponse(
        { status: 'destinationConfirmed' },
        'destination',
      )?.phase,
      'done',
    );
  });
});

describe('adminLoginSettingsChange recovery', () => {
  /** メール方式も保存確認に進み、未知の応答では保存を許可しない */
  it('requires recovery acknowledgement and rejects unknown statuses', () => {
    assert.equal(
      viewAfterConfirmResponse(
        {
          status: 'recoveryCodes',
          method: 'email',
          recoveryCodes: ['example'],
        },
        'destination',
      )?.phase,
      'recovery',
    );
    assert.equal(
      viewAfterConfirmResponse(
        { status: 'acknowledgeRequired', method: 'totp' },
        'destination',
      )?.phase,
      'recovery',
    );
    assert.equal(
      viewAfterConfirmResponse({ status: 'unknown' }, 'destination'),
      null,
    );
  });
});

describe('adminQrMarkup', () => {
  /** XML 宣言を除き、script を含む SVG は捨てる */
  it('keeps the svg element and rejects scripts', () => {
    const svg = adminQrMarkup(
      '<?xml version="1.0" encoding="UTF-8"?><svg><rect /></svg>',
    );
    assert.equal(svg, '<svg><rect /></svg>');
    assert.equal(adminQrMarkup('<svg><script></script></svg>'), null);
  });
});
