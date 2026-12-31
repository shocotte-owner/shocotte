'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { SettingsSubNav } from '@/components/admin/SettingsSubNav';
import { SiteInitializeBackupList } from '@/components/admin/SiteInitializeBackupList';
import { SiteInitializeForm } from '@/components/admin/SiteInitializeForm';
import { AdminPageSection, AdminPanel } from '@/components/admin/ui';
import { useSiteInitializePage } from '@/hooks/useSiteInitializePage';

/** サイト初期化（migrate:fresh --seed 相当） */
export default function AdminSettingsInitializePage() {
  const page = useSiteInitializePage();

  return (
    <div className='space-y-6'>
      <SettingsSubNav />
      <AdminPageSection
        title={page.t('ui.pageMeta.settingsInitialize.title')}
        description={page.t('ui.pageMeta.settingsInitialize.description')}
      >
        {(page.loadError || page.actionError) && (
          <AdminAlertBanner
            tone='error'
            message={page.loadError ?? page.actionError ?? ''}
          />
        )}

        <SiteInitializeForm
          confirmed={page.confirmed}
          backup={page.backup}
          pending={page.pending}
          onConfirmedChange={page.setConfirmed}
          onBackupChange={page.setBackup}
          onSubmit={page.runInitialize}
        />

        <AdminPanel className='mt-6 space-y-4'>
          <h2 className='text-base font-semibold text-slate-900'>
            {page.t('ui.settings.initialize.backupsHeading')}
          </h2>
          <SiteInitializeBackupList
            backups={page.backups}
            downloading={page.downloading}
            onDownload={(filename) => void page.downloadBackup(filename)}
          />
        </AdminPanel>
      </AdminPageSection>
    </div>
  );
}
