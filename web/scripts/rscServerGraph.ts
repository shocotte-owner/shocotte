/**
 * サーバーコンポーネントから use client を越えずに届くファイルを集める。
 */
import ts from 'typescript';
import { parseSource, resolveModule } from './rscBoundary';

const SERVER_ENTRY =
  /(?:^|\/)(?:page|layout|template|default|loading|not-found|forbidden|unauthorized)\.tsx$/;

/**
 * サーバーエントリから届くファイル
 *
 * @param files ソース一覧
 * @param srcDir web/src
 * @param clientFiles use client のファイル
 */
export function serverReachableFiles(
  files: readonly string[],
  srcDir: string,
  clientFiles: ReadonlySet<string>,
): Set<string> {
  const imports = importTargets(files, srcDir);
  const queue = serverEntries(files, srcDir, clientFiles);
  const reached = new Set<string>();
  while (queue.length > 0) {
    const file = queue.pop();
    if (!file || reached.has(file) || clientFiles.has(file)) continue;
    reached.add(file);
    enqueueImports(imports.get(file) ?? [], clientFiles, reached, queue);
  }
  return reached;
}

/**
 * 未訪問のサーバー import をキューへ足す
 *
 * @param targets import 先
 * @param clientFiles use client のファイル
 * @param reached 訪問済み
 * @param queue 探索キュー
 */
function enqueueImports(
  targets: readonly string[],
  clientFiles: ReadonlySet<string>,
  reached: ReadonlySet<string>,
  queue: string[],
): void {
  for (const target of targets) {
    if (!reached.has(target) && !clientFiles.has(target)) queue.push(target);
  }
}

/**
 * app のサーバーエントリ
 *
 * @param files ソース一覧
 * @param srcDir web/src
 * @param clientFiles use client のファイル
 */
function serverEntries(
  files: readonly string[],
  srcDir: string,
  clientFiles: ReadonlySet<string>,
): string[] {
  const entries: string[] = [];
  for (const file of files) {
    if (isServerEntry(file, srcDir) && !clientFiles.has(file)) {
      entries.push(file);
    }
  }
  return entries;
}

/**
 * App Router のサーバー入口か
 *
 * @param file ソースパス
 * @param srcDir web/src
 */
function isServerEntry(file: string, srcDir: string): boolean {
  const rel = file.slice(srcDir.length + 1).replaceAll('\\', '/');
  return rel.startsWith('app/') && SERVER_ENTRY.test(rel);
}

/**
 * 値 import の解決先
 *
 * @param files ソース一覧
 * @param srcDir web/src
 */
function importTargets(
  files: readonly string[],
  srcDir: string,
): Map<string, string[]> {
  const imports = new Map<string, string[]>();
  for (const file of files) {
    imports.set(file, valueImportTargets(file, srcDir));
  }
  return imports;
}

/**
 * 実行時に読み込む相対 import とエイリアス import
 *
 * @param file 検査対象
 * @param srcDir web/src
 */
function valueImportTargets(file: string, srcDir: string): string[] {
  const targets: string[] = [];
  for (const statement of parseSource(file).statements) {
    const specifier = runtimeSpecifier(statement);
    if (specifier === null) continue;
    const resolved = resolveModule(file, srcDir, specifier);
    if (resolved) targets.push(resolved);
  }
  return targets;
}

/**
 * 実行時 import の文字列。型だけの import は除く
 *
 * @param statement 文
 */
function runtimeSpecifier(statement: ts.Statement): string | null {
  if (ts.isImportDeclaration(statement)) {
    return importSpecifier(statement);
  }
  if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) return null;
  if (!statement.moduleSpecifier) return null;
  if (!ts.isStringLiteral(statement.moduleSpecifier)) return null;
  return statement.moduleSpecifier.text;
}

/**
 * 値を含む import の文字列
 *
 * @param statement import 文
 */
function importSpecifier(statement: ts.ImportDeclaration): string | null {
  if (statement.importClause && !hasValueImport(statement.importClause)) {
    return null;
  }
  if (!ts.isStringLiteral(statement.moduleSpecifier)) return null;
  return statement.moduleSpecifier.text;
}

/**
 * 値の import を含むか
 *
 * @param clause import 句
 */
function hasValueImport(clause: ts.ImportClause): boolean {
  if (clause.isTypeOnly) return false;
  if (clause.name || !clause.namedBindings) return clause.name !== undefined;
  if (ts.isNamespaceImport(clause.namedBindings)) return true;
  for (const element of clause.namedBindings.elements) {
    if (!element.isTypeOnly) return true;
  }
  return false;
}
