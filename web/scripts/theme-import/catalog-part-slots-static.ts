/**
 * page.static スロット定義
 */
import type { ThemePartSlotDefinition } from './catalog-part-slots';

/** page.static のスロット */
export const PAGE_STATIC_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'static-eyebrow',
    description:
      'タイトル上ラベル（CMS page.eyebrow。空は非表示。chrome.eyebrow）',
    expansion: 'dynamic-inner',
    jsxExpression: '{chrome.eyebrow}',
    requiredInInput: false,
    omitWhenExpression: 'chrome.eyebrow',
  },
  {
    id: 'static-title',
    description: '固定ページタイトル見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{page.title}',
    requiredInInput: false,
  },
  {
    id: 'static-lead',
    description: 'タイトル直下リード（CMS page.lead。空は非表示。chrome.lead）',
    expansion: 'dynamic-inner',
    jsxExpression: '{chrome.lead}',
    requiredInInput: false,
    omitWhenExpression: 'chrome.lead',
  },
  {
    id: 'static-hero-media',
    description:
      '見出し付近の画像 1 点（CMS heroMediaUrl。空は非表示。通常は img）',
    expansion: 'dynamic-inner',
    jsxExpression: '',
    requiredInInput: false,
    omitWhenExpression: 'chrome.heroMediaUrl',
    jsxAttributeExpressions: {
      src: 'chrome.heroMediaUrl',
    },
  },
  {
    id: 'static-body',
    description: '固定ページ本文（sanitizeHtml 済み bodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'bodyHtml',
    requiredInInput: false,
  },
  {
    id: 'static-cta',
    description:
      'ページ固有 CTA 1 本（CMS ctaLabel+ctaHref。どちらか空なら非表示）',
    expansion: 'dynamic-inner',
    jsxExpression: '{chrome.ctaLabel}',
    requiredInInput: false,
    omitWhenExpression: 'chrome.ctaLabel && chrome.ctaHref',
    jsxAttributeExpressions: {
      href: 'chrome.ctaHref',
    },
  },
];
