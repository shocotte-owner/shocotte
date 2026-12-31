import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import type { ArticleFormValues } from '@/components/admin/article-form/articleFormTypes';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { AdminEmpty, AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { adminHref } from '@/lib/adminPath';
import {
  createArticlePreviewDraft,
  createPagePreviewDraft,
  createTopPreviewDraft,
} from '@/lib/themePreview/createDraftAction';
import type { TopPreviewFormValues } from '@/lib/themePreview/mapTopDraftToPreview';
import { useEffect, useRef, useState } from 'react';
import { match } from 'ts-pattern';

/** テーマプレビュー iframe の入力 */
export type ThemePreviewFrameProps =
  | {
      kind: 'article';
      values: ArticleFormValues;
      categoryLabel: string;
      tagLabel: string;
    }
  | {
      kind: 'page';
      values: PageFormValues;
    }
  | {
      kind: 'notFoundDefault';
    }
  | {
      kind: 'top';
      values: TopPreviewFormValues;
    };

/**
 * 下書きを保存し iframe 用 URL を返す。権限不足は null
 *
 * @param parsed 下書き
 * @param basePath 管理ベースパス
 */
async function buildThemePreviewSrc(
  parsed: ThemePreviewFrameProps,
  basePath: string,
): Promise<string | null> {
  return match(parsed)
    .with({ kind: 'notFoundDefault' }, () =>
      Promise.resolve(
        adminHref('/admin/content-preview/not-found-default', basePath),
      ),
    )
    .with({ kind: 'article' }, async (entry) => {
      const draftId = await createArticlePreviewDraft(
        entry.values,
        entry.categoryLabel,
        entry.tagLabel,
      );
      if (draftId === null) {
        return null;
      }

      return `${adminHref('/admin/content-preview/article', basePath)}?draft=${encodeURIComponent(draftId)}`;
    })
    .with({ kind: 'page' }, async (entry) => {
      const draftId = await createPagePreviewDraft(entry.values);
      if (draftId === null) {
        return null;
      }

      return `${adminHref('/admin/content-preview/page', basePath)}?draft=${encodeURIComponent(draftId)}`;
    })
    .with({ kind: 'top' }, async (entry) => {
      const draftId = await createTopPreviewDraft(entry.values);
      if (draftId === null) {
        return null;
      }

      return `${adminHref('/admin/content-preview/top', basePath)}?draft=${encodeURIComponent(draftId)}`;
    })
    .exhaustive();
}

/**
 * 未保存フォームを公開テーマの本文だけで iframe 表示する
 *
 * @param props 記事・固定ページ・TOP・未登録 404 既定
 */
export function ThemePreviewFrame(props: ThemePreviewFrameProps) {
  const { t } = useAdminI18n();
  const tRef = useRef(t);
  const basePath = useAdminBasePath();
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const draftSignature = match(props)
    .with({ kind: 'article' }, (entry) =>
      JSON.stringify({
        kind: 'article',
        values: entry.values,
        categoryLabel: entry.categoryLabel,
        tagLabel: entry.tagLabel,
      }),
    )
    .with({ kind: 'page' }, (entry) =>
      JSON.stringify({ kind: 'page', values: entry.values }),
    )
    .with({ kind: 'notFoundDefault' }, () =>
      JSON.stringify({ kind: 'notFoundDefault' }),
    )
    .with({ kind: 'top' }, (entry) =>
      JSON.stringify({ kind: 'top', values: entry.values }),
    )
    .exhaustive();

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  // 翻訳関数は依存にしない。Server Action 後の refresh で参照だけ変わると下書きを作り直す
  useEffect(() => {
    let cancelled = false;
    const parsed = JSON.parse(draftSignature) as ThemePreviewFrameProps;

    setSrc(null);
    setError(null);

    void buildThemePreviewSrc(parsed, basePath).then(
      (nextSrc) => {
        if (cancelled) {
          return;
        }

        if (nextSrc === null) {
          setError(tRef.current('ui.preview.loadFailed'));
          return;
        }

        setSrc(nextSrc);
      },
      () => {
        if (!cancelled) {
          setError(tRef.current('ui.preview.loadFailed'));
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [draftSignature, basePath]);

  if (error !== null) {
    return <AdminEmpty message={error} />;
  }

  if (src === null) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return (
    <iframe
      title={t('ui.preview.frameTitle')}
      src={src}
      className={
        props.kind === 'top'
          ? 'mt-3 h-[48rem] w-full rounded border border-slate-200 bg-white'
          : 'mt-3 h-[32rem] w-full rounded border border-slate-200 bg-white'
      }
    />
  );
}
