/**
 * convert-part-html 内部で渡す変換コンテキスト
 */
export interface ThemePartConvertContext {
  /** PublicFormView フォールバック JSX */
  formViewJsxExpression?: string;
  /** シェルが参照する FormView コンポーネント名 */
  formViewComponentRef?: string;
}
