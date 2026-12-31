/**
 * list-map スロット向けの共有 HTML スニペット（ブリーフ・フィクスチャ・サンプル生成用）
 */

/** 記事 list-map 1 行テンプレに必須の data-shocotte-bind キー */
export const THEME_LIST_MAP_ARTICLE_BIND_KEYS = ['article.title'] as const;

/** 記事 list-map 1 行テンプレに必須の data-shocotte-bind-href キー */
export const THEME_LIST_MAP_ARTICLE_BIND_HREF_KEYS = ['article.slug'] as const;

/** 商品 list-map 1 行テンプレに必須の data-shocotte-bind キー */
export const THEME_LIST_MAP_PRODUCT_BIND_KEYS = ['product.name'] as const;

/** 商品 list-map 1 行テンプレに必須の data-shocotte-bind-href キー */
export const THEME_LIST_MAP_PRODUCT_BIND_HREF_KEYS = ['product.slug'] as const;

/** nav list-map 1 行テンプレに必須の data-shocotte-bind キー */
export const THEME_LIST_MAP_NAV_BIND_KEYS = ['nav.label'] as const;

/** nav list-map 1 行テンプレに必須の data-shocotte-bind-href キー */
export const THEME_LIST_MAP_NAV_BIND_HREF_KEYS = ['nav.href'] as const;

/** footer リンク列テンプレに必須の data-shocotte-bind キー */
export const THEME_FOOTER_LINK_COLUMN_BIND_KEYS = [
  'footer.column.title',
] as const;

/** footer リンク 1 件テンプレに必須の data-shocotte-bind キー */
export const THEME_FOOTER_LINK_ITEM_BIND_KEYS = ['footer.link.label'] as const;

/** footer リンク 1 件テンプレに必須の data-shocotte-bind-href キー */
export const THEME_FOOTER_LINK_ITEM_BIND_HREF_KEYS = [
  'footer.link.href',
] as const;

/** スロット ID ごとの list-map 必須 bind */
export const THEME_LIST_MAP_SLOT_BIND_REQUIREMENTS: Readonly<
  Record<
    string,
    {
      bindKeys: readonly string[];
      bindHrefKeys: readonly string[];
      bindSrcKeys?: readonly string[];
    }
  >
> = {
  articles: {
    bindKeys: THEME_LIST_MAP_ARTICLE_BIND_KEYS,
    bindHrefKeys: THEME_LIST_MAP_ARTICLE_BIND_HREF_KEYS,
  },
  'hub-articles': {
    bindKeys: THEME_LIST_MAP_ARTICLE_BIND_KEYS,
    bindHrefKeys: THEME_LIST_MAP_ARTICLE_BIND_HREF_KEYS,
  },
  products: {
    bindKeys: THEME_LIST_MAP_PRODUCT_BIND_KEYS,
    bindHrefKeys: THEME_LIST_MAP_PRODUCT_BIND_HREF_KEYS,
    bindSrcKeys: ['product.primaryMediaUrl'],
  },
  nav: {
    bindKeys: THEME_LIST_MAP_NAV_BIND_KEYS,
    bindHrefKeys: THEME_LIST_MAP_NAV_BIND_HREF_KEYS,
  },
};

/** 記事 list-map 向けの後方互換エイリアス */
export const THEME_LIST_MAP_REQUIRED_BIND_KEYS =
  THEME_LIST_MAP_ARTICLE_BIND_KEYS;

/** 記事 list-map 向けの後方互換エイリアス */
export const THEME_LIST_MAP_REQUIRED_BIND_HREF_KEYS =
  THEME_LIST_MAP_ARTICLE_BIND_HREF_KEYS;

/** layout.shell の footer スロットに必須の CMS bind キー（スロットがある場合） */
export const THEME_LAYOUT_FOOTER_REQUIRED_BIND_KEYS = [
  'settings.siteFooterDescriptionHtml',
  'settings.siteFooterCopyrightHtml',
] as const;

/** 記事リスト list-map 用の 1 行テンプレ（ul > li） */
export const THEME_LIST_MAP_ARTICLE_LI_SNIPPET = `    <li class="group py-6">
      <time data-shocotte-bind="article.publishedAt" class="text-sm text-muted">
        2026.03.15
      </time>
      <a
        data-shocotte-bind-href="article.slug"
        data-shocotte-bind="article.title"
        class="mt-2 block text-lg font-medium text-foreground group-hover:text-accent"
      >
        タイトル
      </a>
      <p data-shocotte-bind="article.excerpt" class="mt-2 text-sm text-muted">
        抜粋
      </p>
    </li>`;

/** page.home 向け list-map 1 行テンプレ（section > article） */
export const THEME_LIST_MAP_HOME_ARTICLE_SNIPPET = `    <article class="border-b border-border pb-4">
      <a
        data-shocotte-bind-href="article.slug"
        data-shocotte-bind="article.title"
        class="font-medium text-foreground hover:text-accent"
      >
        タイトル
      </a>
      <p data-shocotte-bind="article.excerpt" class="mt-1 text-sm text-muted">
        抜粋
      </p>
    </article>`;

/**
 * articles スロット付き ul リストマークアップを組み立てる
 *
 * @param listClass ul に付与する Tailwind クラス
 */
export function buildArticlesListMapUlHtml(listClass: string): string {
  return `<ul data-shocotte-slot="articles" class="${listClass}">
${THEME_LIST_MAP_ARTICLE_LI_SNIPPET}
  </ul>`;
}

/**
 * hub-articles スロット付き ul リストマークアップを組み立てる
 *
 * @param listClass ul に付与する Tailwind クラス
 */
export function buildHubArticlesListMapUlHtml(listClass: string): string {
  return `<ul data-shocotte-slot="hub-articles" class="${listClass}">
${THEME_LIST_MAP_ARTICLE_LI_SNIPPET}
  </ul>`;
}

/**
 * page.home の articles スロット付き section を組み立てる
 *
 * @param sectionClass section に付与する Tailwind クラス
 */
export function buildHomeArticlesListMapSectionHtml(
  sectionClass: string,
): string {
  return `<section data-shocotte-slot="articles" class="${sectionClass}">
${THEME_LIST_MAP_HOME_ARTICLE_SNIPPET}
  </section>`;
}

/** 商品 list-map 用の 1 行テンプレ（ul > li。主画像サムネ必須） */
export const THEME_LIST_MAP_PRODUCT_LI_SNIPPET = `    <li class="flex gap-3 border-b border-border pb-3">
      <img
        data-shocotte-bind-src="product.primaryMediaUrl"
        class="h-16 w-16 shrink-0 object-contain"
        alt=""
      />
      <div class="min-w-0 flex-1">
        <a
          data-shocotte-bind-href="product.slug"
          data-shocotte-bind="product.name"
          class="text-lg text-accent hover:underline"
        >商品名</a>
        <p data-shocotte-bind="product.price" class="mt-1 text-sm text-muted">¥1,000</p>
      </div>
    </li>`;

/** products スロットが部品 HTML に無いときのフォールバック JSX（カタログ用） */
// language=JSX
export const THEME_PRODUCTS_LIST_MAP_FALLBACK_JSX = `<ul className="space-y-3">
  {products.data.map((product) => (
    <li key={product.id} className="flex gap-3 border-b border-border pb-3">
      {product.mediaUrls[0] ? (
        <img
          src={product.mediaUrls[0]}
          alt={product.name || product.slug}
          className="h-16 w-16 shrink-0 object-contain"
        />
      ) : (
        <div
          className="h-16 w-16 shrink-0 border border-dashed border-border bg-muted/30"
          aria-hidden
        />
      )}
      <div className="min-w-0 flex-1">
        <Link
          href={publicHref(
            detailHrefWithListBack(
              '/shop/products/' + product.slug,
              listBackHref,
            ),
            publicI18n,
          )}
          className="text-lg text-accent hover:underline"
        >
          {product.name}
        </Link>
        <p className="mt-1 text-sm text-muted">
          <PublicEcPriceStack {...publicEcProductPrices(product)} currency={ecCurrency} t={t} />
        </p>
      </div>
    </li>
  ))}
</ul>`;

/**
 * products スロット付き ul リストマークアップを組み立てる
 *
 * @param listClass ul に付与する Tailwind クラス
 */
export function buildProductsListMapUlHtml(listClass: string): string {
  return `<ul data-shocotte-slot="products" class="${listClass}">
${THEME_LIST_MAP_PRODUCT_LI_SNIPPET}
  </ul>`;
}

/** nav list-map 用の 1 行テンプレ（nav > a） */
export const THEME_LIST_MAP_NAV_LINK_SNIPPET = `  <a
    data-shocotte-bind="nav.label"
    data-shocotte-bind-href="nav.href"
    href="/"
    class="shrink-0 whitespace-nowrap text-sm font-medium text-muted hover:text-foreground aria-[current=page]:text-foreground"
  >
    ホーム
  </a>`;

/**
 * nav スロット付きマークアップを組み立てる
 *
 * @param navClass nav に付与する Tailwind クラス
 */
export function buildNavListMapHtml(navClass: string): string {
  return `<nav data-shocotte-slot="nav" class="${navClass}">
${THEME_LIST_MAP_NAV_LINK_SNIPPET}
</nav>`;
}

/** form-part-row テンプレに必須の data-shocotte-bind キー */
export const THEME_FORM_PART_ROW_BIND_KEYS = ['form.part.label'] as const;

/** form-view 向けフィールド 1 行テンプレ */
export const THEME_FORM_PART_ROW_SNIPPET = `    <div data-shocotte-slot="form-part-row" class="space-y-2">
      <label
        data-shocotte-bind="form.part.label"
        class="block text-sm font-medium text-foreground"
      >
        お名前
      </label>
      <div data-shocotte-slot="form-part-field"></div>
    </div>`;

/**
 * form-view スロット付き form マークアップを組み立てる
 *
 * @param formClass form に付与する Tailwind クラス
 */
export function buildFormViewMapHtml(formClass: string): string {
  return `<form data-shocotte-slot="form-view" class="${formClass}">
${THEME_FORM_PART_ROW_SNIPPET}
    <button type="submit" class="rounded-lg bg-accent px-6 py-2 text-sm font-medium text-accent-foreground">
      送信
    </button>
  </form>`;
}

/** layout.shell の footer スロット向け bind 付きサンプル */
export const THEME_LAYOUT_FOOTER_BIND_SNIPPET = `  <footer data-shocotte-slot="footer" class="border-t border-border py-10">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div
        data-shocotte-bind="settings.siteFooterDescriptionHtml"
        class="prose-theme max-w-none text-sm text-muted"
      >
        <p>フッター説明（デザイン時プレースホルダ）</p>
      </div>
      <div
        data-shocotte-slot="footer-link-columns"
        class="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div data-shocotte-slot="footer-link-column">
          <h3
            data-shocotte-bind="footer.column.title"
            class="text-sm font-semibold uppercase tracking-wider text-foreground"
          >
            サービス
          </h3>
          <ul class="mt-4 space-y-2 text-sm text-muted">
            <li>
              <a
                data-shocotte-bind="footer.link.label"
                data-shocotte-bind-href="footer.link.href"
                href="/"
                class="hover:text-accent hover:underline"
              >
                コンサルティング
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div
        data-shocotte-bind="settings.siteFooterCopyrightHtml"
        class="mt-4 text-sm text-muted"
      >
        <p>© サイト名</p>
      </div>
    </div>
  </footer>`;

/** footer リンク 1 件テンプレ（ul > li > a） */
export const THEME_FOOTER_LINK_ITEM_SNIPPET = `            <li>
              <a
                data-shocotte-bind="footer.link.label"
                data-shocotte-bind-href="footer.link.href"
                href="/"
                class="hover:text-accent hover:underline"
              >
                コンサルティング
              </a>
            </li>`;

/** footer リンク列 1 列テンプレ */
export const THEME_FOOTER_LINK_COLUMN_SNIPPET = `        <div data-shocotte-slot="footer-link-column">
          <h3
            data-shocotte-bind="footer.column.title"
            class="text-sm font-semibold uppercase tracking-wider text-foreground"
          >
            サービス
          </h3>
          <ul class="mt-4 space-y-2 text-sm text-muted">
${THEME_FOOTER_LINK_ITEM_SNIPPET}
          </ul>
        </div>`;
