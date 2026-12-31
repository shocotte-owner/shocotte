import { useAdminForm } from '@/hooks/useAdminForm';
import { useAdminHref } from '@/hooks/useAdminHref';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { apiGet } from '@/lib/browserClient';
import { localeMapToWire, wireToLocaleMap } from '@/lib/translatableContent';
import type {
  EcProduct,
  EcProductFormState,
  EcProductMediaItem,
  EcTaxCategory,
} from '@/modules/ec/types';
import { EC_PRODUCT_MEDIA_MAX } from '@/modules/ec/types';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

/** 空の作成フォーム */
function emptyForm(): EcProductFormState {
  return {
    slug: '',
    nameMap: {},
    descriptionMap: {},
    price: '0',
    isPublished: false,
    stockQuantity: '0',
    stockUnlimited: false,
    maxPurchaseQuantity: '',
    discountType: '',
    discountPercent: '',
    discountAmount: '',
    discountQuantityLimit: '',
    discountLabelMap: {},
    taxCategoryId: '',
    mediaItems: [],
    fulfillmentType: 'physical',
    digitalAccessHtmlMap: {},
  };
}

/**
 * Wire の mediaIds / mediaPaths（同じ長さ・存在する分だけ）からフォーム用アイテムを組む
 */
function mediaItemsFromProduct(product: EcProduct): EcProductMediaItem[] {
  const paths = product.mediaPaths ?? [];
  const ids = product.mediaIds ?? [];
  const len = Math.min(ids.length, paths.length, EC_PRODUCT_MEDIA_MAX);
  const items: EcProductMediaItem[] = [];

  for (let i = 0; i < len; i += 1) {
    const id = ids[i];
    const path = paths[i];
    if (id === undefined || path === undefined || path === '') {
      continue;
    }
    items.push({ id, path });
  }

  return items;
}

/** Wire からフォーム state を組み立てる */
function formFromProduct(
  product: EcProduct,
  primaryLocale: string,
): EcProductFormState {
  return {
    id: product.id,
    slug: product.slug,
    nameMap: wireToLocaleMap(product.name, primaryLocale),
    descriptionMap: wireToLocaleMap(product.description, primaryLocale),
    price: String(product.price),
    isPublished: product.isPublished,
    stockQuantity: String(product.stockQuantity),
    stockUnlimited: product.stockUnlimited,
    maxPurchaseQuantity:
      product.maxPurchaseQuantity === null
        ? ''
        : String(product.maxPurchaseQuantity),
    discountType:
      product.discountType === 'percent' || product.discountType === 'amount'
        ? product.discountType
        : '',
    discountPercent: product.discountPercent ?? '',
    discountAmount:
      product.discountAmount === null ? '' : String(product.discountAmount),
    discountQuantityLimit:
      product.discountQuantityLimit === null
        ? ''
        : String(product.discountQuantityLimit),
    discountLabelMap: wireToLocaleMap(product.discountLabel, primaryLocale),
    taxCategoryId:
      product.taxCategoryId === null ? '' : String(product.taxCategoryId),
    mediaItems: mediaItemsFromProduct(product),
    fulfillmentType:
      product.fulfillmentType === 'digital' ? 'digital' : 'physical',
    digitalAccessHtmlMap: wireToLocaleMap(
      product.digitalAccessHtml,
      primaryLocale,
    ),
  };
}

/** フォーム state から保存 Wire を組み立てる */
function productSubmitPayload(
  form: EcProductFormState,
  i18nEnabled: boolean,
  primaryLocale: string,
) {
  return {
    id: form.id,
    slug: form.slug,
    name: localeMapToWire(form.nameMap, i18nEnabled, primaryLocale),
    description: localeMapToWire(
      form.descriptionMap,
      i18nEnabled,
      primaryLocale,
    ),
    price: Number(form.price),
    isPublished: form.isPublished,
    stockQuantity: Number(form.stockQuantity),
    stockUnlimited: form.stockUnlimited,
    maxPurchaseQuantity:
      form.maxPurchaseQuantity.trim() === ''
        ? null
        : Number(form.maxPurchaseQuantity),
    discountType: form.discountType === '' ? null : form.discountType,
    discountPercent:
      form.discountType === 'percent' && form.discountPercent.trim() !== ''
        ? form.discountPercent.trim()
        : null,
    discountAmount:
      form.discountType === 'amount' && form.discountAmount.trim() !== ''
        ? Number(form.discountAmount)
        : null,
    discountQuantityLimit:
      form.discountQuantityLimit.trim() === ''
        ? null
        : Number(form.discountQuantityLimit),
    discountLabel: localeMapToWire(
      form.discountLabelMap,
      i18nEnabled,
      primaryLocale,
    ),
    taxCategoryId:
      form.taxCategoryId === '' ? null : Number(form.taxCategoryId),
    mediaIds: form.mediaItems.map((item) => item.id),
    fulfillmentType: form.fulfillmentType,
    digitalAccessHtml: localeMapToWire(
      form.digitalAccessHtmlMap,
      i18nEnabled,
      primaryLocale,
    ),
  };
}

/** 商品フォームの読込・保存 state */
export function useEcProductFormPage(productId?: number) {
  const { t } = useAdminI18n();
  const router = useRouter();
  const toAdminHref = useAdminHref();
  const locale = useContentEditLocale();
  const [form, setForm] = useState<EcProductFormState>(emptyForm);
  const [taxCategories, setTaxCategories] = useState<EcTaxCategory[]>([]);
  const [priceTaxMode, setPriceTaxMode] = useState<'inclusive' | 'exclusive'>(
    'inclusive',
  );
  const [loading, setLoading] = useState(productId !== undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  /** 保存成功後に一覧へ戻る */
  function goToProductList() {
    router.push(toAdminHref('/admin/ec/products'));
  }

  const adminForm = useAdminForm<ReturnType<typeof productSubmitPayload>>({
    createPath: '/admin/ec/products',
    successMessage: t('ui.ec.productSaved'),
    onSuccess: goToProductList,
  });

  /** 税区分と（編集時）商品を取得 */
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const taxes = await apiGet<{
        taxCategories: EcTaxCategory[];
        priceTaxMode: 'inclusive' | 'exclusive';
      }>('/admin/ec/product-form-options');
      setTaxCategories(taxes.taxCategories);
      setPriceTaxMode(
        taxes.priceTaxMode === 'exclusive' ? 'exclusive' : 'inclusive',
      );
      if (productId === undefined) {
        setForm(emptyForm());
        return;
      }
      const product = await apiGet<EcProduct>(
        `/admin/ec/products/${productId}`,
      );
      setForm(formFromProduct(product, locale.primaryLocale));
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('ui.errors.loadFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [locale.primaryLocale, productId, t]);

  useEffect(() => {
    if (locale.loading) {
      return;
    }
    void load();
  }, [locale.loading, load]);

  /** 保存 */
  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    void adminForm.submit(
      productSubmitPayload(form, locale.i18nEnabled, locale.primaryLocale),
    );
  }

  return {
    t,
    locale,
    form,
    setForm,
    taxCategories,
    priceTaxMode,
    loading,
    loadError,
    pickerOpen,
    setPickerOpen,
    adminForm,
    handleSubmit,
  };
}
