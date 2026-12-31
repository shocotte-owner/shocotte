import type { TopSectionDraft } from '@/lib/topSections';
import {
  setSectionBodyHtmlValue,
  syncBodyHtmlMapsWithSections,
  type TopSectionBodyHtmlMaps,
} from '@/lib/topSettingsTranslatable';

/** セクション 1 件更新の結果 */
export type TopSectionChangeResult =
  | { kind: 'replace-all'; sections: TopSectionDraft[] }
  | {
      kind: 'patch';
      sections: TopSectionDraft[];
      sectionStructure: TopSectionDraft[];
      bodyHtmlMaps: TopSectionBodyHtmlMaps;
    };

/** セクション 1 件の変更を状態へ反映する */
export function applyTopSectionDraftChange({
  sections,
  bodyHtmlMaps,
  index,
  section,
  editLocale,
}: {
  sections: TopSectionDraft[];
  bodyHtmlMaps: TopSectionBodyHtmlMaps;
  index: number;
  section: TopSectionDraft;
  editLocale: string;
}): TopSectionChangeResult {
  const previous = sections[index];
  if (!previous) {
    const nextSections = sections.map((current, i) =>
      i === index ? section : current,
    );

    return {
      kind: 'replace-all',
      sections: nextSections,
    };
  }

  let nextMaps = bodyHtmlMaps;
  if (
    section.type === 'html' &&
    previous.type === 'html' &&
    section.bodyHtml !== previous.bodyHtml
  ) {
    nextMaps = setSectionBodyHtmlValue(
      nextMaps,
      section.id,
      editLocale,
      section.bodyHtml,
    );
  }

  const nextSections = sections.map((current, i) =>
    i === index ? section : current,
  );

  if (previous.type !== section.type || previous.id !== section.id) {
    return {
      kind: 'replace-all',
      sections: nextSections,
    };
  }

  return {
    kind: 'patch',
    sections: nextSections,
    sectionStructure: nextSections,
    bodyHtmlMaps: nextMaps,
  };
}

/** セクション列全体の変更を bodyHtml マップへ同期する */
export function replaceTopSectionDrafts(
  sections: TopSectionDraft[],
  bodyHtmlMaps: TopSectionBodyHtmlMaps,
  primaryLocale: string,
): {
  sectionStructure: TopSectionDraft[];
  sections: TopSectionDraft[];
  bodyHtmlMaps: TopSectionBodyHtmlMaps;
} {
  return {
    sectionStructure: sections,
    sections,
    bodyHtmlMaps: syncBodyHtmlMapsWithSections(
      bodyHtmlMaps,
      sections,
      primaryLocale,
    ),
  };
}
