/**
 * 会員ページ部品の form-view ラッパー検証
 */
import { isMemberThemePartId } from './catalog-member-parts';
import { memberPartHasFormViewFormWrapper } from './normalize-member-part-form-wrapper';
import { themeImportViolation } from './violation-codes';

/**
 * 会員部品で form-view を <form> で包むことを拒否する
 *
 * @param options 部品 ID・HTML・ファイル名
 */
export function lintMemberPartFormViewWrapperViolations(options: {
  partId: string;
  html: string;
  fileName: string;
}): string[] {
  if (!isMemberThemePartId(options.partId)) {
    return [];
  }

  if (!memberPartHasFormViewFormWrapper(options.html)) {
    return [];
  }

  return [
    themeImportViolation('member.form_view_form_wrapper', {
      fileName: options.fileName,
      partId: options.partId,
      slotId: 'form-view',
    }),
  ];
}
