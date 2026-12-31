import { useAdminI18n } from '@/hooks/useAdminI18n';
import { RichTextEditorPane } from './RichTextEditorPane';
import { useRichTextEditorState } from './useRichTextEditorState';

/** リッチテキストエディタ props */
type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  /** 親が枠線を持つとき用。二重枠を避ける */
  variant?: 'default' | 'embedded';
};

/**
 * TipTap リッチテキストエディタ（管理画面共通）
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = '10rem',
  variant = 'default',
}: RichTextEditorProps) {
  const { t } = useAdminI18n();
  const resolvedPlaceholder = placeholder ?? t('ui.richText.placeholder');
  const { editor, isHtmlMode, htmlContent, setHtmlContent, toggleHtmlMode } =
    useRichTextEditorState({
      value,
      onChange,
      placeholder: resolvedPlaceholder,
    });

  const rootClass =
    variant === 'embedded'
      ? 'bg-white'
      : 'rounded border border-slate-300 bg-white';

  if (!editor) {
    return (
      <div className={rootClass}>
        <div
          className='animate-pulse p-4 text-sm text-slate-400'
          style={{ minHeight }}
        >
          {t('ui.richText.loading')}
        </div>
      </div>
    );
  }

  return (
    <div className={rootClass}>
      <RichTextEditorPane
        editor={editor}
        isHtmlMode={isHtmlMode}
        htmlContent={htmlContent}
        minHeight={minHeight}
        onHtmlChange={(html) => {
          setHtmlContent(html);
          onChange(html);
        }}
        onToggleHtmlMode={toggleHtmlMode}
      />
    </div>
  );
}
