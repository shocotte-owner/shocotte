import { getApiErrorState } from '@/hooks/useAdminList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import {
  adminSecurityResultPhase,
  adminSecurityStartPath,
  EMPTY_ADMIN_SECURITY_FORM,
  type AdminSecurityForm,
  type AdminSecurityResult,
} from '@/lib/adminSecurity';
import { apiMutate } from '@/lib/browserClient';
import { match } from 'ts-pattern';

/** API 操作が参照・更新する画面状態 */
export type AdminSecurityFlowContext = {
  form: AdminSecurityForm;
  patch: (value: Partial<AdminSecurityForm>) => void;
  refresh: () => Promise<void>;
  t: AdminTranslateFn;
};

/** 完了後は秘密情報を破棄して本人状態を読み直す */
async function finish(context: AdminSecurityFlowContext) {
  context.patch({ ...EMPTY_ADMIN_SECURITY_FORM, completed: true, busy: true });
  await context.refresh();
}

/** 再認証が完了したら選択済みの操作を開始し、既知の応答だけを表示する */
async function apply(
  context: AdminSecurityFlowContext,
  result: AdminSecurityResult,
  source: 'reauth' | 'operation',
) {
  if (result.status === 'reauthenticated') {
    context.patch({ password: '', code: '' });
    const started = await apiMutate<AdminSecurityResult>(
      'POST',
      adminSecurityStartPath(context.form.intent),
    );
    if (started) await apply(context, started, 'operation');
    return;
  }
  if (result.status === 'completed') {
    await finish(context);
    return;
  }
  const phase = adminSecurityResultPhase(result, source);
  if (phase === null)
    throw new Error(context.t('ui.security.unexpectedResponse'));
  context.patch({ phase, material: result, code: '' });
}

/** 現在の入力段階が送る URL */
function submitPath(form: AdminSecurityForm) {
  return match(form.phase)
    .with('password', 'reauthCode', () => '/admin/security/reauthenticate')
    .with('enrollment', () => '/admin/security/enrollment/confirm')
    .with('email', () => '/admin/security/email/confirm')
    .with('recovery', () => '/admin/security/enrollment/acknowledge')
    .with('idle', () => null)
    .exhaustive();
}

/** 入力を送信する。再発行済みコードの保管確認はブラウザーで閉じる */
export async function submitAdminSecurity(context: AdminSecurityFlowContext) {
  const { form, patch, t } = context;
  if (form.busy) return;
  patch({ busy: true, error: null });
  try {
    if (form.phase === 'recovery' && form.intent === 'regenerate') {
      await finish(context);
      return;
    }
    const path = submitPath(form);
    if (path === null) return;
    const reauth = match(form.phase)
      .with('password', 'reauthCode', () => true)
      .otherwise(() => false);
    const result = await apiMutate<AdminSecurityResult>(
      'POST',
      path,
      reauth
        ? { password: form.password, code: form.code || null }
        : { code: form.code },
    );
    if (result) await apply(context, result, reauth ? 'reauth' : 'operation');
  } catch (err) {
    patch({ error: getApiErrorState(err, t).banner });
  } finally {
    patch({ busy: false });
  }
}

/** 現在の確認用途のメールを再送する。送信間隔は API が決定する */
export async function resendAdminSecurity(context: AdminSecurityFlowContext) {
  const { form, patch, t } = context;
  if (form.busy) return;
  patch({ busy: true, error: null });
  try {
    const reauth = form.phase === 'reauthCode';
    const result = await apiMutate<AdminSecurityResult>(
      'POST',
      reauth ? '/admin/security/reauthenticate' : '/admin/security/email/send',
      reauth ? { password: form.password } : undefined,
    );
    if (result) await apply(context, result, reauth ? 'reauth' : 'operation');
  } catch (err) {
    patch({ error: getApiErrorState(err, t).banner });
  } finally {
    patch({ busy: false });
  }
}
