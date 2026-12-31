/**
 * page.form スロット定義
 */
import type { ThemePartSlotDefinition } from './catalog-part-slots';

/** page.form のスロット */
export const PAGE_FORM_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'form-eyebrow',
    description: 'フォームのタイトル上ラベル（CMS eyebrow。空は非表示）',
    expansion: 'dynamic-inner',
    jsxExpression: '{form.eyebrow}',
    requiredInInput: false,
    omitWhenExpression: 'form.eyebrow',
  },
  {
    id: 'form-title',
    description: 'フォームページの見出し（CMS 固定ページの title）',
    expansion: 'dynamic-inner',
    jsxExpression: '{form.title}',
    requiredInInput: false,
  },
  {
    id: 'form-intro',
    description: 'フォームページ intro（sanitizeHtml 済み bodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'bodyHtml',
    requiredInInput: false,
  },
  {
    id: 'form-part-row',
    description: 'フォームフィールド 1 行テンプレ（form.parts を map）',
    expansion: 'preserve',
    jsxExpression: '',
    requiredInInput: false,
  },
  {
    id: 'form-part-field',
    description: 'フォーム入力 UI（PublicFormPartField 配線）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '<PublicFormPartField part={part} value={values[part.fieldKey] ?? ""} onChange={(v) => setValue(part.fieldKey, v)} error={fieldErrors[part.fieldKey]} disabled={busy} hideLabel />',
    requiredInInput: false,
  },
  {
    id: 'form-view',
    description:
      '公開フォーム（取込後ルートは常に form。class は残る。form.parts list-map。空のとき PublicFormView にフォールバック）',
    expansion: 'form-view-map',
    jsxExpression: '<PublicFormView form={form} />',
    requiredInInput: false,
  },
];
