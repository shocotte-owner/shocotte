'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { SettingsSaveBar } from '@/components/admin/BasicSiteSettingFields';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { MailPreviewModal } from '@/components/admin/MailPreviewModal';
import { AdminLoading, AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { EcContentLocaleSummary } from '@/modules/ec/EcContentLocaleSummary';
import { EcMailKindPanel } from '@/modules/ec/EcMailKindPanel';
import { EC_MAIL_KIND_DEFS } from '@/modules/ec/ecMailKinds';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import { useEcMailSettingsForm } from '@/modules/ec/useEcMailSettingsForm';

/** 購入者メール設定（ec モジュール所有） */
export function EcMailPageClient() {
  return (
    <ContentEditLocaleProvider>
      <EcMailPageInner />
    </ContentEditLocaleProvider>
  );
}

/** Provider 内のメール設定フォーム */
function EcMailPageInner() {
  const { t } = useAdminI18n();
  const form = useEcMailSettingsForm();

  if (form.loadError) {
    return (
      <EcSubNavFrame>
        <AdminAlertBanner tone='error' message={form.loadError} />
      </EcSubNavFrame>
    );
  }

  if (form.loading || form.settings === null) {
    return (
      <EcSubNavFrame>
        <AdminLoading label={t('ui.common.loading')} />
      </EcSubNavFrame>
    );
  }

  const settings = form.settings;

  return (
    <EcSubNavFrame>
      <form onSubmit={form.save} className='space-y-6' noValidate>
        <AdminFormAlerts
          banner={formAlertBanner(form.saveError, form.fieldErrors)}
        />
        <AdminPageSection
          title={t('ui.pageMeta.ecMail.title')}
          description={t('ui.pageMeta.ecMail.description')}
        >
          <div className='mb-4 space-y-3'>
            <ContentEditLocaleSwitcher compact />
            <EcContentLocaleSummary fieldMaps={form.fieldMaps} />
          </div>
          <div className='space-y-6'>
            {EC_MAIL_KIND_DEFS.map((def) => (
              <EcMailKindPanel
                key={def.wire}
                def={def}
                kind={settings[def.wire]}
                editLocale={form.editLocale}
                disabled={form.saving}
                previewBusy={form.previewBusy}
                onEnabledChange={(enabled) =>
                  form.setKindEnabled(def.wire, enabled)
                }
                onTextChange={(field, value) =>
                  form.setKindText(def.wire, field, value)
                }
                onPreview={() =>
                  void form.runPreview(def.apiKind, t(def.headingKey))
                }
              />
            ))}
          </div>
          {form.previewError ? (
            <p className='mt-4 text-sm text-red-600'>{form.previewError}</p>
          ) : null}
          <div className='mt-6'>
            <SettingsSaveBar saving={form.saving} />
          </div>
        </AdminPageSection>
      </form>
      <MailPreviewModal
        open={form.previewOpen}
        title={form.previewTitle}
        html={form.previewHtml}
        onClose={form.closePreview}
      />
    </EcSubNavFrame>
  );
}
