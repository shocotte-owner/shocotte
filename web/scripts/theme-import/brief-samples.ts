import { match } from 'ts-pattern';
import { assertValidThemeImportSlug } from './brief-slug';
import { getThemePartById, type ThemePartId } from './catalog';
import { isEcThemePartId, type EcThemePartId } from './catalog-ec-parts';
import {
  buildArticlesListMapUlHtml,
  buildFormViewMapHtml,
  buildHomeArticlesListMapSectionHtml,
  buildHubArticlesListMapUlHtml,
  buildNavListMapHtml,
  THEME_LAYOUT_FOOTER_BIND_SNIPPET,
} from './catalog-list-map-snippets';
import {
  isMemberThemePartId,
  type MemberThemePartId,
} from './catalog-member-parts';

/**
 * layout.shell サンプル HTML
 *
 * @param slug テーマ slug
 */
function buildLayoutShellSampleHtml(slug: string): string {
  return `<!-- ${getThemePartById('layout.shell').inputFileName} -->
<div class="theme-${slug} flex min-h-screen flex-col">
  <div class="hidden" aria-hidden="true">
    <span data-shocotte-token="accent" data-shocotte-value="#a855f7"></span>
    <span data-shocotte-token="font-sans" data-shocotte-value="'Inter', system-ui, sans-serif"></span>
  </div>
  <header class="flex items-center gap-4">
    <a
      data-shocotte-slot="site-name"
      href="/"
      class="flex shrink-0 items-center gap-2 font-bold"
    >
      <span
        class="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-sm font-bold text-accent-foreground"
        >…</span
      >
      <span data-shocotte-bind="settings.siteName">…</span>
    </a>
    <div data-shocotte-slot="user-menu" class="flex shrink-0 items-center">
      <span
        class="flex shrink-0 items-center gap-3 whitespace-nowrap text-sm text-muted"
      >
        <span>ログイン</span>
        <span>会員登録</span>
      </span>
    </div>
    ${buildNavListMapHtml('flex min-w-0 gap-4')}
    <div data-shocotte-slot="header-extras" class="shrink-0"></div>
  </header>
  <nav
    data-shocotte-slot="breadcrumb"
    class="mx-auto w-full max-w-7xl px-4 pt-4 text-sm text-muted sm:px-6 lg:px-8"
    aria-label="Breadcrumb"
  >
    <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <li><a href="/">…</a></li>
      <li aria-hidden="true">/</li>
      <li>…</li>
    </ol>
  </nav>
  <main data-shocotte-slot="children"></main>
${THEME_LAYOUT_FOOTER_BIND_SNIPPET}
</div>`;
}

/**
 * page.home サンプル HTML
 */
function buildPageHomeSampleHtml(): string {
  return `<!-- ${getThemePartById('page.home').inputFileName} -->
<!-- 枠の外にヒーローやカードを置かない。空スロットの穴埋めもしない -->
<div class="space-y-8">
  <div data-shocotte-top-section="html" data-shocotte-section="html">
    <div data-shocotte-slot="top-html-body"></div>
  </div>
  <section data-shocotte-top-section="articles" data-shocotte-section="articles">
    ${buildHomeArticlesListMapSectionHtml('space-y-4')}
  </section>
</div>`;
}

/**
 * page.article-list サンプル HTML
 *
 * 見出し・intro・eyebrow は CMS 親 Page
 */
function buildPageArticleListSampleHtml(): string {
  return `<!-- ${getThemePartById('page.article-list').inputFileName} -->
<div class="space-y-6">
  <header class="space-y-2">
    <p data-shocotte-slot="page-eyebrow" class="text-sm uppercase tracking-wider">…</p>
    <h1 data-shocotte-slot="page-title" class="text-2xl font-bold">…</h1>
    <div data-shocotte-slot="page-intro" class="prose-theme max-w-none text-muted">…</div>
  </header>
  ${buildArticlesListMapUlHtml('divide-y divide-border')}
  <nav data-shocotte-slot="pagination" class="pt-4"></nav>
</div>`;
}

/**
 * page.article-detail サンプル HTML
 */
function buildPageArticleDetailSampleHtml(): string {
  return `<!-- ${getThemePartById('page.article-detail').inputFileName} -->
<article class="space-y-4">
  <a data-shocotte-slot="article-back" href="/articles" class="text-sm text-muted">…</a>
  <h1 data-shocotte-slot="article-title" class="text-2xl font-bold">…</h1>
  <div data-shocotte-slot="article-body" class="prose-theme max-w-none">…</div>
</article>`;
}

/**
 * page.static サンプル HTML
 */
function buildPageStaticSampleHtml(): string {
  return `<!-- ${getThemePartById('page.static').inputFileName} -->
<article class="space-y-4">
  <p data-shocotte-slot="static-eyebrow" class="text-xs font-medium tracking-wide text-muted">…</p>
  <h1 data-shocotte-slot="static-title" class="text-2xl font-bold">…</h1>
  <p data-shocotte-slot="static-lead" class="text-sm text-muted">…</p>
  <img data-shocotte-slot="static-hero-media" class="max-h-80 w-full rounded object-cover" alt="" />
  <div data-shocotte-slot="static-body" class="prose-theme max-w-none">…</div>
  <a data-shocotte-slot="static-cta" href="/contact" class="inline-flex rounded border border-foreground px-4 py-2 text-sm font-medium">…</a>
</article>`;
}

/**
 * page.articles-hub サンプル HTML
 */
function buildPageArticlesHubSampleHtml(): string {
  return `<!-- ${getThemePartById('page.articles-hub').inputFileName} -->
<div class="space-y-6">
  <header class="space-y-3">
    <p data-shocotte-slot="hub-eyebrow" class="text-xs font-medium tracking-wide text-muted">…</p>
    <h1 data-shocotte-slot="hub-title" class="text-2xl font-bold">…</h1>
    <div data-shocotte-slot="hub-intro" class="prose-theme max-w-none text-muted">…</div>
  </header>
  ${buildHubArticlesListMapUlHtml('divide-y divide-border')}
  <nav data-shocotte-slot="pagination" class="pt-4"></nav>
</div>`;
}

/**
 * page.form サンプル HTML
 */
function buildPageFormSampleHtml(): string {
  return `<!-- ${getThemePartById('page.form').inputFileName} -->
<div class="space-y-6">
  <p data-shocotte-slot="form-eyebrow" class="text-xs font-medium tracking-wide text-muted">…</p>
  <h1 data-shocotte-slot="form-title" class="text-2xl font-bold">…</h1>
  <div data-shocotte-slot="form-intro" class="prose-theme max-w-none">…</div>
  ${buildFormViewMapHtml('mt-8 space-y-6')}
</div>`;
}

/**
 * 会員ページ部品のサンプル HTML
 *
 * @param partId 会員部品 ID
 */
function buildMemberPageSampleHtml(partId: MemberThemePartId): string {
  const heading = match(partId)
    .with('page.member-login', () => '会員ログイン')
    .with('page.member-register', () => '会員登録')
    .with('page.member-forgot-password', () => 'パスワードをお忘れですか')
    .with('page.member-reset-password', () => '新しいパスワード')
    .with('page.member-account', () => 'マイページ')
    .exhaustive();
  const wrapperClass =
    partId === 'page.member-account'
      ? 'mx-auto max-w-lg space-y-4'
      : 'mx-auto max-w-sm space-y-4';

  return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="${wrapperClass}">
  <h1 class="text-xl font-bold">${heading}</h1>
  <div data-shocotte-slot="form-view"></div>
</div>`;
}

/**
 * EC ページ部品のサンプル HTML
 *
 * @param partId EC 部品 ID
 */
function buildEcPageSampleHtml(partId: EcThemePartId): string {
  return match(partId)
    .with('page.ec-product-list', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-3xl space-y-6">
  <h1 data-shocotte-slot="page-title" class="text-2xl font-bold">ショップ</h1>
  <ul data-shocotte-slot="products" class="space-y-3">
    <li class="flex gap-3 border-b border-border pb-3">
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
    </li>
  </ul>
  <nav data-shocotte-slot="pagination" class="flex justify-center gap-2"></nav>
</div>`;
    })
    .with('page.ec-product-detail', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-3xl space-y-6">
  <h1 data-shocotte-slot="product-title" class="text-2xl font-bold">商品名</h1>
  <p data-shocotte-slot="product-price" class="text-lg">¥1,000</p>
  <img data-shocotte-slot="product-media" class="max-h-80 w-full rounded object-contain" alt="" />
  <div data-shocotte-slot="product-body" class="whitespace-pre-wrap text-muted">説明</div>
  <div data-shocotte-slot="add-to-cart"></div>
</div>`;
    })
    .with('page.ec-cart', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-2xl space-y-8 px-4 py-16 sm:px-6">
  <header class="space-y-3">
    <p><a href="/shop" class="text-sm text-accent hover:underline">← ショップへ戻る</a></p>
    <h1 class="text-3xl font-bold">カート</h1>
  </header>
  <div class="border-t border-border pt-8" data-shocotte-slot="ec-cart-view"></div>
</div>`;
    })
    .with('page.ec-checkout', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-2xl space-y-8 px-4 py-16 sm:px-6">
  <header class="space-y-3">
    <p class="flex flex-col gap-2 sm:flex-row sm:gap-x-4">
      <a href="/shop/cart" class="text-sm text-accent hover:underline">← カートへ戻る</a>
      <a href="/shop/shipping?from=checkout" class="text-sm text-accent hover:underline">送付先を登録・編集</a>
    </p>
    <h1 class="text-3xl font-bold">レジ</h1>
    <p class="text-sm text-muted">連絡先と送付先を確認し、注文を確定してください。</p>
  </header>
  <div class="border-t border-border pt-8" data-shocotte-slot="ec-checkout-view"></div>
</div>`;
    })
    .with('page.ec-order-complete', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-2xl space-y-8 px-4 py-16 sm:px-6">
  <header class="space-y-3">
    <h1 class="text-3xl font-bold">ご注文ありがとうございます</h1>
    <p class="text-sm text-muted">注文を受け付けました。振込案内をご確認ください。</p>
  </header>
  <div class="border-t border-border pt-8" data-shocotte-slot="ec-order-complete-view"></div>
</div>`;
    })
    .with('page.ec-order-history', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-2xl space-y-8 px-4 py-16 sm:px-6">
  <header class="space-y-3">
    <h1 class="text-3xl font-bold">注文履歴</h1>
    <p class="text-sm text-muted">ご自身の注文を確認できます。</p>
    <p class="flex flex-col gap-2 sm:flex-row sm:gap-x-4">
      <a href="/shop/shipping" class="text-sm text-accent hover:underline">送付先を登録・編集</a>
      <a href="/shop" class="text-sm text-accent hover:underline">← ショップへ戻る</a>
    </p>
  </header>
  <div class="border-t border-border pt-8" data-shocotte-slot="ec-order-history-view"></div>
</div>`;
    })
    .with('page.ec-order-detail', () => {
      return `<!-- ${getThemePartById(partId).inputFileName} -->
<div class="mx-auto max-w-2xl space-y-8 px-4 py-16 sm:px-6">
  <header class="space-y-3">
    <p><a href="/shop/orders" class="text-sm text-accent hover:underline">← 注文履歴へ戻る</a></p>
    <h1 class="text-3xl font-bold">注文詳細</h1>
  </header>
  <div class="border-t border-border pt-8" data-shocotte-slot="ec-order-detail-view"></div>
</div>`;
    })
    .exhaustive();
}

/**
 * page.top サンプル HTML
 */
function buildPageTopSampleHtml(): string {
  return `<!-- ${getThemePartById('page.top').inputFileName} -->
<section data-shocotte-top-mode="page" class="space-y-4">
  <h1 data-shocotte-slot="top-page-title" class="text-2xl font-bold">…</h1>
  <div data-shocotte-slot="top-page-body" class="prose-theme max-w-none">…</div>
</section>
<section data-shocotte-top-mode="article" class="space-y-4">
  <h1 data-shocotte-slot="top-article-title" class="text-2xl font-bold">…</h1>
  <div data-shocotte-slot="top-article-body" class="prose-theme max-w-none">…</div>
</section>`;
}

/**
 * 部品のサンプル HTML 骨格を返す
 *
 * @param slug テーマ slug
 * @param partId 部品 ID
 */
export function buildPartSampleHtml(slug: string, partId: ThemePartId): string {
  assertValidThemeImportSlug(slug);

  if (partId === 'layout.shell') {
    return buildLayoutShellSampleHtml(slug);
  }

  if (partId === 'page.home') {
    return buildPageHomeSampleHtml();
  }

  if (partId === 'page.article-list') {
    return buildPageArticleListSampleHtml();
  }

  if (partId === 'page.article-detail') {
    return buildPageArticleDetailSampleHtml();
  }

  if (partId === 'page.static') {
    return buildPageStaticSampleHtml();
  }

  if (partId === 'page.articles-hub') {
    return buildPageArticlesHubSampleHtml();
  }

  if (partId === 'page.form') {
    return buildPageFormSampleHtml();
  }

  if (isMemberThemePartId(partId)) {
    return buildMemberPageSampleHtml(partId);
  }

  if (isEcThemePartId(partId)) {
    return buildEcPageSampleHtml(partId);
  }

  return buildPageTopSampleHtml();
}
