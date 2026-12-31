import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { submitThemeImportRequest } from '@/lib/themeImportApi';
import {
  deriveThemeImportFileSelection,
  deriveThemeImportFileSelectionFromInput,
  loadThemeImportManifestFromSelection,
  removeUnsafeThemeImportSvgFiles,
  THEME_IMPORT_MAX_FOLDER_FILES,
  type ThemeImportFileSelection,
} from '@/lib/themeImportForm';
import { listMissingThemeImportMediaPaths } from '@/lib/themeImportManifest';
import { useState, useTransition } from 'react';

/** 管理画面の翻訳関数 */
type ThemeImportTranslator = ReturnType<typeof useAdminI18n>['t'];

/** ファイル選択反映用の状態更新 */
interface ThemeImportSelectionSetters {
  setSelectedFiles: (files: File[]) => void;
  setExcludedCount: (count: number) => void;
  setSlug: (value: string) => void;
  setName: (value: string) => void;
  setManifestLoaded: (value: boolean) => void;
  setManifestError: (value: string | null) => void;
  setMessage: (value: string | null) => void;
  setError: (value: string | null) => void;
}

/**
 * 選択ファイルからメタを読み込み slug / name を返す
 *
 * @param files 選択ファイル
 * @param t 翻訳関数
 */
async function readManifestFieldsFromFiles(
  files: File[],
  t: ThemeImportTranslator,
): Promise<
  { slug: string; name: string; media: string[] } | { error: string } | null
> {
  try {
    const manifest = await loadThemeImportManifestFromSelection(files);
    if (!manifest) {
      return null;
    }

    const missingMedia = listMissingThemeImportMediaPaths(
      files,
      manifest.media,
    );
    if (missingMedia.length > 0) {
      return {
        error: t('ui.settings.themeImport.mediaMissing', {
          list: missingMedia.join(', '),
        }),
      };
    }

    return manifest;
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : t('ui.settings.themeImport.manifestInvalid'),
    };
  }
}

/**
 * 上限超過の選択を UI 状態へ反映する
 *
 * @param selection 導出結果
 * @param t 翻訳関数
 * @param setters 状態更新
 */
function applyOverLimitSelection(
  selection: ThemeImportFileSelection,
  t: ThemeImportTranslator,
  setters: ThemeImportSelectionSetters,
): void {
  setters.setSelectedFiles([]);
  setters.setExcludedCount(selection.excludedCount);
  setters.setSlug('');
  setters.setName('');
  setters.setManifestError(
    t('ui.settings.themeImport.folderTooLarge', {
      max: THEME_IMPORT_MAX_FOLDER_FILES,
    }),
  );
}

/**
 * ファイル選択を安全な部品一覧へ整え、メタを読む
 *
 * @param files ブラウザ FileList
 * @param t 翻訳関数
 * @param setters 状態更新
 */
async function applyThemeImportFileSelection(
  files: FileList | null,
  t: ThemeImportTranslator,
  setters: ThemeImportSelectionSetters,
): Promise<void> {
  const nextSelection = deriveThemeImportFileSelectionFromInput(files);
  setters.setManifestLoaded(false);
  setters.setMessage(null);
  setters.setError(null);

  if (nextSelection.overLimit) {
    applyOverLimitSelection(nextSelection, t, setters);
    return;
  }

  const { files: safeFiles, removedCount } =
    await removeUnsafeThemeImportSvgFiles(nextSelection.selectedFiles);

  setters.setSelectedFiles(safeFiles);
  setters.setExcludedCount(nextSelection.excludedCount + removedCount);
  setters.setManifestError(null);

  const manifestResult = await readManifestFieldsFromFiles(safeFiles, t);
  if (!manifestResult) {
    return;
  }

  if ('error' in manifestResult) {
    setters.setSlug('');
    setters.setName('');
    setters.setManifestError(manifestResult.error);
    return;
  }

  setters.setSlug(manifestResult.slug);
  setters.setName(manifestResult.name);
  setters.setManifestLoaded(true);
}

/**
 * 取り込み API を呼び出し UI 向け結果を返す
 *
 * @param params 送信パラメータ
 * @param t 翻訳関数
 * @param onSuccess 成功時コールバック
 */
async function submitThemeImportForm(
  params: { slug: string; name: string; files: File[] },
  t: ThemeImportTranslator,
  onSuccess?: (slug: string) => void,
): Promise<{
  message: string | null;
  error: string | null;
  output: string | null;
  violations: string[];
  fallbackPages: string[];
  warnings: string[];
}> {
  try {
    const result = await submitThemeImportRequest({
      slug: params.slug.trim(),
      name: params.name.trim(),
      files: params.files,
    });

    return mapThemeImportSubmitResult(result, t, () =>
      onSuccess?.(params.slug.trim()),
    );
  } catch (err) {
    const state = getApiErrorState(err, t);
    return {
      message: null,
      error: state.banner || t('ui.errors.processFailed'),
      output: null,
      violations: [],
      fallbackPages: [],
      warnings: [],
    };
  }
}

/**
 * API 応答を取り込みフォーム結果へ変換する
 *
 * @param result API 応答
 * @param t 翻訳関数
 * @param onSuccess 成功時コールバック
 */
function mapThemeImportSubmitResult(
  result: Awaited<ReturnType<typeof submitThemeImportRequest>>,
  t: ThemeImportTranslator,
  onSuccess: () => void,
): {
  message: string | null;
  error: string | null;
  output: string | null;
  violations: string[];
  fallbackPages: string[];
  warnings: string[];
} {
  if (result.success) {
    onSuccess();
    return {
      message: t('ui.settings.themeImport.success'),
      error: null,
      output: result.output || null,
      violations: result.violations ?? [],
      fallbackPages: result.fallbackPages ?? [],
      warnings: result.warnings ?? [],
    };
  }

  return {
    message: null,
    error: t('ui.settings.themeImport.failed'),
    output: result.output || null,
    violations: result.violations ?? [],
    fallbackPages: result.fallbackPages ?? [],
    warnings: result.warnings ?? [],
  };
}

/** 取り込み API の UI 向け結果 */
type ThemeImportFormResult = Awaited<ReturnType<typeof submitThemeImportForm>>;

/** 取り込み結果の表示状態 */
interface ThemeImportResultSetters {
  setMessage: (value: string | null) => void;
  setError: (value: string | null) => void;
  setOutput: (value: string | null) => void;
  setViolations: (value: string[]) => void;
  setFallbackPages: (value: string[]) => void;
  setWarnings: (value: string[]) => void;
}

/**
 * 取り込み結果をフォーム状態へ反映する
 *
 * @param result API 変換結果
 * @param resultSetters 結果表示
 * @param selectionSetters 選択状態
 */
function applyThemeImportFormResult(
  result: ThemeImportFormResult,
  resultSetters: ThemeImportResultSetters,
  selectionSetters: ThemeImportSelectionSetters,
): void {
  resultSetters.setMessage(result.message);
  resultSetters.setError(result.error);
  resultSetters.setOutput(result.output);
  resultSetters.setViolations(result.violations);
  resultSetters.setFallbackPages(result.fallbackPages);
  resultSetters.setWarnings(result.warnings);
  if (result.message === null) {
    return;
  }

  selectionSetters.setSelectedFiles([]);
  selectionSetters.setExcludedCount(0);
  selectionSetters.setSlug('');
  selectionSetters.setName('');
  selectionSetters.setManifestLoaded(false);
  selectionSetters.setManifestError(null);
}

/** 部品 HTML 取り込みフォームの状態 */
export function useThemeImport(
  disabled = false,
  options?: { onSuccess?: (slug: string) => void },
) {
  const { t } = useAdminI18n();
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [excludedCount, setExcludedCount] = useState(0);
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [output, setOutput] = useState<string | null>(null);
  const [violations, setViolations] = useState<string[]>([]);
  const [fallbackPages, setFallbackPages] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileSelection = deriveThemeImportFileSelection(selectedFiles);

  const selectionSetters: ThemeImportSelectionSetters = {
    setSelectedFiles,
    setExcludedCount,
    setSlug,
    setName,
    setManifestLoaded,
    setManifestError,
    setMessage,
    setError,
  };
  const resultSetters: ThemeImportResultSetters = {
    setMessage,
    setError,
    setOutput,
    setViolations,
    setFallbackPages,
    setWarnings,
  };

  /** ファイル選択を反映する */
  async function handleFilesChange(files: FileList | null) {
    await applyThemeImportFileSelection(files, t, selectionSetters);
  }

  /** テーマ取り込み API を実行する */
  function runImport() {
    if (
      pending ||
      disabled ||
      !fileSelection.hasManifest ||
      !fileSelection.hasLayoutShell ||
      slug.trim() === '' ||
      selectedFiles.length === 0
    ) {
      return;
    }

    setMessage(null);
    setOutput(null);
    setViolations([]);
    setFallbackPages([]);
    setWarnings([]);
    setError(null);

    startTransition(async () => {
      const result = await submitThemeImportForm(
        { slug, name, files: selectedFiles },
        t,
        options?.onSuccess,
      );
      applyThemeImportFormResult(result, resultSetters, selectionSetters);
    });
  }

  return {
    slug,
    setSlug,
    name,
    setName,
    selectedFiles,
    excludedCount,
    handleFilesChange,
    manifestLoaded,
    manifestError,
    hasManifest: fileSelection.hasManifest,
    hasLayoutShell: fileSelection.hasLayoutShell,
    message,
    output,
    violations,
    fallbackPages,
    warnings,
    error,
    pending,
    runImport,
    canRun:
      !disabled &&
      !pending &&
      fileSelection.hasManifest &&
      fileSelection.hasLayoutShell &&
      slug.trim() !== '' &&
      manifestError === null &&
      selectedFiles.length > 0,
  };
}
