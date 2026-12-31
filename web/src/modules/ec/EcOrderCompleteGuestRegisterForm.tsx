import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { memberRegister } from '@/lib/browserClient';
import {
  attachBrowserEcGuestOrder,
  rememberBrowserEcGuestOrderPendingAttach,
} from '@/lib/browserClient/ecOrder';
import { ensureCsrf } from '@/lib/browserClient/http';
import { formMutedTextClass } from '@/lib/formControlClass';
import { settingFlag, type SiteSettings } from '@/lib/siteSettingsShared';
import { EcOrderCompleteGuestRegisterActions } from '@/modules/ec/EcOrderCompleteGuestRegisterActions';
import { EcOrderCompleteGuestRegisterFields } from '@/modules/ec/EcOrderCompleteGuestRegisterFields';
import { useState, type FormEvent } from 'react';

/**
 * 登録 API → 仮紐づけ →（確認不要なら）即昇格
 */
async function registerAndAttachGuestOrder(input: {
  email: string;
  password: string;
  name: string;
  legalRequired: boolean;
  t: (key: string) => string;
  onPending: (email: string) => void;
  onAttached: () => void;
  setBanner: (message: string | null) => void;
}): Promise<void> {
  const trimmedName = input.name.trim();
  const result = await memberRegister({
    email: input.email,
    password: input.password,
    ...(trimmedName !== '' ? { name: trimmedName } : {}),
    ...(input.legalRequired
      ? { agreePrivacy: '1' as const, agreeTerms: '1' as const }
      : {}),
  });
  await rememberBrowserEcGuestOrderPendingAttach(input.email);
  if (result.emailVerificationRequired) {
    input.onPending(input.email);
    return;
  }
  await ensureCsrf(true);
  const attached = await attachBrowserEcGuestOrder();
  if (attached.attached) {
    input.onAttached();
    return;
  }
  input.setBanner(input.t('ui.ec.guestRegisterAttachSkipped'));
}

/**
 * 注文完了の任意会員登録フォーム（二択のあと展開）
 *
 * @param settings     公開設定
 * @param contactEmail メール初期値
 * @param contactName  氏名初期値
 * @param onPending    確認メール待ち
 * @param onAttached   紐付け完了
 */
export function EcOrderCompleteGuestRegisterForm({
  settings,
  contactEmail,
  contactName,
  onPending,
  onAttached,
}: {
  settings: SiteSettings;
  contactEmail: string;
  contactName: string;
  onPending: (email: string) => void;
  onAttached: () => void;
}) {
  const { t } = usePublicI18n();
  const legalRequired = settingFlag(settings.memberRegistrationLegalRequired);
  const [email, setEmail] = useState(contactEmail);
  const [name, setName] = useState(contactName);
  const [password, setPassword] = useState('');
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  /** 登録して当該注文を紐付ける */
  async function submit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await registerAndAttachGuestOrder({
        email,
        password,
        name,
        legalRequired,
        t,
        onPending,
        onAttached,
        setBanner,
      });
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className='space-y-4 rounded border border-border px-4 py-4'>
      <GuestRegisterFormIntro t={t} />
      <form onSubmit={(e) => void submit(e)} className='space-y-4' noValidate>
        <EcOrderCompleteGuestRegisterFields
          settings={settings}
          email={email}
          name={name}
          password={password}
          banner={banner}
          fieldErrors={fieldErrors}
          busy={busy}
          t={t}
          setEmail={setEmail}
          setName={setName}
          setPassword={setPassword}
          setBanner={setBanner}
          setFieldErrors={setFieldErrors}
        />
        <EcOrderCompleteGuestRegisterActions
          settings={settings}
          legalRequired={legalRequired}
          agreePrivacy={agreePrivacy}
          agreeTerms={agreeTerms}
          fieldErrors={fieldErrors}
          busy={busy}
          t={t}
          setAgreePrivacy={setAgreePrivacy}
          setAgreeTerms={setAgreeTerms}
          setBanner={setBanner}
          setFieldErrors={setFieldErrors}
        />
      </form>
    </section>
  );
}

/**
 * フォーム上部のメリット説明
 *
 * @param t 翻訳
 */
function GuestRegisterFormIntro({ t }: { t: (key: string) => string }) {
  return (
    <div className={`space-y-3 text-sm ${formMutedTextClass}`}>
      <p className='font-medium text-foreground'>
        {t('ui.ec.guestRegisterFormIntro')}
      </p>
      <p>{t('ui.ec.guestRegisterSaveNote')}</p>
      <ul className='list-none space-y-1'>
        <li>・{t('ui.ec.guestRegisterFormBenefitOmit')}</li>
        <li>・{t('ui.ec.guestRegisterFormBenefitHistory')}</li>
        <li>・{t('ui.ec.guestRegisterFormBenefitStatus')}</li>
      </ul>
    </div>
  );
}
