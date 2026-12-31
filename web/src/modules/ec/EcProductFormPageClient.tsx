'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import {
  AdminButton,
  AdminButtonLink,
  AdminLoading,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminListBackHref } from '@/hooks/useAdminListBackHref';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { isAdminMediaImage } from '@/lib/adminMediaHelpers';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { resolveTranslatableString } from '@/lib/translatableContent';
import { EcContentLocaleSummary } from '@/modules/ec/EcContentLocaleSummary';
import {
  EcProductCommerceFields,
  EcProductIdentityFields,
} from '@/modules/ec/EcProductFormFields';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import type { EcProductFormState } from '@/modules/ec/types';
import { EC_PRODUCT_MEDIA_MAX } from '@/modules/ec/types';
import { useEcProductFormPage } from '@/modules/ec/useEcProductFormPage';
import type { Dispatch, SetStateAction } from 'react';

/** 商品作成・編集フォーム（Provider 付き） */
export function EcProductFormPageClient({ productId }: { productId?: number }) {
  return (
    <ContentEditLocaleProvider>
      <EcProductFormPageInner productId={productId} />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の商品フォーム */
function EcProductFormPageInner({ productId }: { productId?: number }) {
  const page = useEcProductFormPage(productId);
  const backHref = useAdminListBackHref('/admin/ec/products');

  if (page.locale.loadError) {
    return (
      <EcSubNavFrame>
        <AdminAlertBanner tone='error' message={page.locale.loadError} />
      </EcSubNavFrame>
    );
  }

  if (page.locale.loading || page.loading) {
    return (
      <EcSubNavFrame>
        <AdminLoading label={page.t('ui.common.loading')} />
      </EcSubNavFrame>
    );
  }

  if (page.loadError) {
    return (
      <EcSubNavFrame>
        <AdminAlertBanner tone='error' message={page.loadError} />
      </EcSubNavFrame>
    );
  }

  return (
    <EcSubNavFrame>
      <EcProductFormBody page={page} backHref={backHref} />
    </EcSubNavFrame>
  );
}

/** useEcProductFormPage の戻り値 */
type EcProductFormPage = ReturnType<typeof useEcProductFormPage>;

/** 商品フォーム本体 */
function EcProductFormBody({
  page,
  backHref,
}: {
  page: EcProductFormPage;
  backHref: string;
}) {
  const { t, locale, form, setForm, adminForm, handleSubmit } = page;
  const isEdit = form.id !== undefined;
  const previewAlt =
    resolveTranslatableString(
      form.nameMap,
      locale.editLocale,
      locale.primaryLocale,
    ) || form.slug;

  return (
    <AdminPageSection
      title={
        isEdit ? t('ui.ec.productEditHeading') : t('ui.ec.productNewHeading')
      }
      actions={
        <AdminButtonLink
          href={backHref}
          variant='secondary'
          className='w-full sm:w-auto'
        >
          {t('ui.common.back')}
        </AdminButtonLink>
      }
    >
      <div className='mb-4 space-y-3'>
        <ContentEditLocaleSwitcher compact />
        <EcContentLocaleSummary
          fieldMaps={{
            name: form.nameMap,
            description: form.descriptionMap,
            digitalAccessHtml: form.digitalAccessHtmlMap,
            discountLabel: form.discountLabelMap,
          }}
        />
      </div>
      <form onSubmit={handleSubmit} className='space-y-4' noValidate>
        <AdminFormAlerts
          banner={formAlertBanner(adminForm.banner, adminForm.fieldErrors)}
        />
        <EcProductIdentityFields
          form={form}
          editLocale={locale.editLocale}
          saving={adminForm.saving}
          fieldErrors={adminForm.fieldErrors}
          setForm={setForm}
          clearFieldError={adminForm.clearFieldError}
          t={t}
        />
        <EcProductCommerceFields
          form={form}
          editLocale={locale.editLocale}
          taxCategories={page.taxCategories}
          priceTaxMode={page.priceTaxMode}
          saving={adminForm.saving}
          fieldErrors={adminForm.fieldErrors}
          setForm={setForm}
          clearFieldError={adminForm.clearFieldError}
          onOpenPicker={() => page.setPickerOpen(true)}
          previewAlt={previewAlt}
          t={t}
        />
        <AdminButton
          type='submit'
          disabled={adminForm.saving}
          className='w-full sm:w-auto'
        >
          {t('ui.common.save')}
        </AdminButton>
      </form>
      <EcProductImagePicker
        open={page.pickerOpen}
        setForm={setForm}
        clearMediaError={() => adminForm.clearFieldError('mediaIds')}
        onClose={() => page.setPickerOpen(false)}
      />
    </AdminPageSection>
  );
}

/** 商品画像用メディアピッカー（画像のみ・最大枚数） */
function EcProductImagePicker({
  open,
  setForm,
  clearMediaError,
  onClose,
}: {
  open: boolean;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearMediaError: () => void;
  onClose: () => void;
}) {
  return (
    <MediaPickerModal
      open={open}
      mimePrefix='image/'
      onClose={onClose}
      onSelect={(item: MediaItemRow) => {
        appendProductMediaItem(item, setForm, clearMediaError, onClose);
      }}
    />
  );
}

/**
 * 選択メディアを商品画像リストへ追加する
 *
 * @param item 選択行
 * @param setForm フォーム更新
 * @param clearMediaError mediaIds エラー解除
 * @param onClose ピッカーを閉じる
 */
function appendProductMediaItem(
  item: MediaItemRow,
  setForm: Dispatch<SetStateAction<EcProductFormState>>,
  clearMediaError: () => void,
  onClose: () => void,
): void {
  if (!isAdminMediaImage(item.mimeType)) {
    return;
  }
  setForm((prev) => {
    if (prev.mediaItems.length >= EC_PRODUCT_MEDIA_MAX) {
      return prev;
    }
    if (prev.mediaItems.some((m) => m.id === item.id)) {
      return prev;
    }
    return {
      ...prev,
      mediaItems: [...prev.mediaItems, { id: item.id, path: item.path }],
    };
  });
  clearMediaError();
  onClose();
}
