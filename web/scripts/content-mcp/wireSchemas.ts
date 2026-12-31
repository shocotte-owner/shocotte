/**
 * コンテンツ MCP Tool 入力（Admin Wire と同じ camel、部分集合にしない）
 */
import {
  CONTENT_CATEGORY_IDS_MAX,
  CONTENT_FORM_PARTS_MAX,
  CONTENT_HTML_BODY_MAX,
  CONTENT_TAG_IDS_MAX,
} from '@/lib/contentHtmlLimits';
import {
  TOP_ARTICLES_LIMIT_MAX,
  TOP_ARTICLES_LIMIT_MIN,
} from '@/lib/topArticlesLimit';
import * as z from 'zod';
import { CONTENT_MCP_PAGE_TYPE_DESCRIBE } from './contentVocabulary';

/**
 * locale 文字列または locale マップ（各文字列に上限）
 *
 * @param max 各 locale 値の最大バイト相当（UTF-8 文字列長）
 */
function translatableWireSchemaWithMax(max: number) {
  const limitedString = z.string().max(max);

  return z.union([limitedString, z.record(z.string(), limitedString)]);
}

/** 空可の translatable（上限付き） */
function optionalTranslatableWithMax(max: number) {
  return z.union([translatableWireSchemaWithMax(max), z.null()]).optional();
}

/** locale 文字列または locale マップ（短い文言用） */
export const translatableWireSchema = translatableWireSchemaWithMax(255);

/** 空可の translatable（短い文言） */
export const optionalTranslatableWireSchema = optionalTranslatableWithMax(500);

/** body／HTML 用（上限付き） */
const bodyTranslatableWireSchema = optionalTranslatableWithMax(
  CONTENT_HTML_BODY_MAX,
);

/** フォームパーツ選択肢 */
export const translatableOptionsWireSchema = z
  .union([
    z.array(z.string()),
    z.record(z.string(), z.array(z.string())),
    z.null(),
  ])
  .optional();

/** フォームパーツ 1 件 */
export const formPartWireSchema = z.object({
  fieldKey: z.string(),
  partType: z.enum([
    'input_text',
    'input_email',
    'input_number',
    'input_regex',
    'datepicker',
    'textarea',
    'radio',
    'checkbox',
  ]),
  label: translatableWireSchema,
  required: z.boolean(),
  options: translatableOptionsWireSchema,
  validationRegex: z.string().nullable().optional(),
  birthdate: z.boolean().optional(),
});

/** 記事作成・更新の本体（id 以外） */
export const articleWriteSchema = z.object({
  title: translatableWireSchema,
  slug: z.string().min(1).max(255),
  body: bodyTranslatableWireSchema,
  excerpt: optionalTranslatableWireSchema,
  metaTitle: optionalTranslatableWithMax(255),
  metaDescription: optionalTranslatableWireSchema,
  status: z.enum(['draft', 'published']).optional(),
  visibility: z.enum(['public', 'member']),
  publishedAt: z.string().nullable().optional(),
  categoryIds: z
    .array(z.number().int())
    .max(CONTENT_CATEGORY_IDS_MAX)
    .optional(),
  tagIds: z.array(z.number().int()).max(CONTENT_TAG_IDS_MAX).optional(),
  /** 更新時必須（create では送らない／Core 楽観ロック） */
  updatedAt: z.string().min(1).optional(),
});

/** 固定ページ作成・更新の本体（id 以外） */
export const pageWriteSchema = z.object({
  title: translatableWireSchema,
  slug: z.string().min(1).max(255),
  body: bodyTranslatableWireSchema,
  eyebrow: optionalTranslatableWithMax(100),
  lead: optionalTranslatableWireSchema,
  metaTitle: optionalTranslatableWithMax(255),
  metaDescription: optionalTranslatableWireSchema,
  visibility: z.enum(['public', 'member']),
  publishedAt: z.string().nullable().optional(),
  status: z.enum(['draft', 'published']).optional(),
  heroMediaId: z.number().int().nullable().optional(),
  ctaLabel: optionalTranslatableWithMax(100),
  ctaHref: z.string().nullable().optional(),
  pageType: z
    .enum(['normal', 'articles', 'form'])
    .describe(CONTENT_MCP_PAGE_TYPE_DESCRIBE),
  filterCategoryId: z.number().int().nullable().optional(),
  filterTagId: z.number().int().nullable().optional(),
  articlesPerPage: z
    .number()
    .int()
    .min(TOP_ARTICLES_LIMIT_MIN)
    .max(TOP_ARTICLES_LIMIT_MAX)
    .optional(),
  formParts: z.array(formPartWireSchema).max(CONTENT_FORM_PARTS_MAX).optional(),
  successMessage: optionalTranslatableWireSchema,
  formSendConfirmationEmail: z.boolean().optional(),
  formConfirmationEmailFieldKey: z.string().optional(),
  formConfirmationEmailFooter: optionalTranslatableWithMax(5000),
  /** 更新時必須（create では送らない／Core 楽観ロック） */
  updatedAt: z.string().min(1).optional(),
});

/** 一覧クエリ（Admin index と同じ） */
export const contentListQuerySchema = z.object({
  q: z.string().optional(),
  status: z.enum(['draft', 'published']).optional(),
  sort: z.string().optional(),
  dir: z.enum(['asc', 'desc']).optional(),
  page: z.number().int().positive().optional(),
  perPage: z.number().int().positive().optional(),
});

/** 記事書き込み入力型 */
export type ArticleWriteInput = z.infer<typeof articleWriteSchema>;

/** 固定ページ書き込み入力型 */
export type PageWriteInput = z.infer<typeof pageWriteSchema>;

/** 一覧クエリ入力型 */
export type ContentListQueryInput = z.infer<typeof contentListQuerySchema>;
