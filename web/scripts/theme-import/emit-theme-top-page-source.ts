/**
 * TopPage.tsx ソース生成
 */
import {
  homePageExportNameFromSlug,
  topPageExportNameFromSlug,
} from './catalog';

/**
 * TopPage.tsx ソースを生成する
 *
 * 公開 TOP はセクション列のみ。page.top の page/article モード JSX は埋め込まない
 * （部品 HTML の検証・変換は import 時に別途行う）
 *
 * @param slug テーマ slug
 * @param hasThemeHomePage 同テーマ HomePage があるか
 */
export function buildTopPageSource(
  slug: string,
  hasThemeHomePage: boolean,
): string {
  const exportName = topPageExportNameFromSlug(slug);
  const homeExport = homePageExportNameFromSlug(slug);
  const homeImport = hasThemeHomePage
    ? `import { ${homeExport} } from './HomePage';`
    : `import { HomePage as ${homeExport} } from '@/themes/_shared/pages/HomePage';`;

  return `${homeImport}
import { EMPTY_ARTICLE_PAGINATOR } from '@/lib/paginatedArticles';
import  { TopPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの TOP ページ */
export async function ${exportName}(props: TopPageProps) {
  return (
    <${homeExport}
      settings={{
        siteName: props.siteName,
        siteDescription: props.siteDescription ?? '',
      }}
      articles={props.articles ?? EMPTY_ARTICLE_PAGINATOR}
      sections={props.sections}
    />
  );
}
`;
}
