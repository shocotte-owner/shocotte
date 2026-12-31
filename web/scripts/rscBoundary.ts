/**
 * サーバーモジュールからクライアント関数を直接呼ぶ箇所を探す。
 * JSX としての描画と props 渡しは対象外。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import { serverReachableFiles } from './rscServerGraph';

/** 検出した境界違反 */
export type RscBoundaryViolation = {
  file: string;
  line: number;
  name: string;
};

/**
 * src 以下の境界違反を返す
 *
 * @param srcDir web/src
 */
export function findRscBoundaryViolations(
  srcDir: string,
): RscBoundaryViolation[] {
  const files = listSourceFiles(srcDir);
  const clientFiles = clientModuleSet(files);
  const serverFiles = serverReachableFiles(files, srcDir, clientFiles);
  const found: RscBoundaryViolation[] = [];
  for (const file of serverFiles) {
    found.push(...violationsInFile(file, srcDir, clientFiles));
  }
  return found;
}

/**
 * use client のファイルだけを集める
 *
 * @param files ソース一覧
 */
function clientModuleSet(files: readonly string[]): Set<string> {
  const clientFiles = new Set<string>();
  for (const file of files) {
    if (isClientModule(file)) clientFiles.add(file);
  }
  return clientFiles;
}

/**
 * 対象ソースを集める
 *
 * @param dir 起点ディレクトリ
 */
function listSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listSourceFiles(path));
      continue;
    }
    if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      files.push(path);
    }
  }
  return files;
}

/**
 * use client 付きモジュールか
 *
 * @param file ソースパス
 */
function isClientModule(file: string): boolean {
  return hasUseClient(parseSource(file));
}

/**
 * 1ファイルの直接呼び出しを返す
 *
 * @param file 検査対象
 * @param srcDir web/src
 * @param clientFiles use client のファイル
 */
function violationsInFile(
  file: string,
  srcDir: string,
  clientFiles: ReadonlySet<string>,
): RscBoundaryViolation[] {
  const source = parseSource(file);
  if (hasUseClient(source)) return [];
  return callsOf(
    source,
    file,
    importedClientNames(source, file, srcDir, clientFiles),
  );
}

/**
 * クライアントモジュールから来た値のローカル名
 *
 * @param source 解析済みソース
 * @param file 検査対象
 * @param srcDir web/src
 * @param clientFiles use client のファイル
 */
function importedClientNames(
  source: ts.SourceFile,
  file: string,
  srcDir: string,
  clientFiles: ReadonlySet<string>,
): Set<string> {
  const names = new Set<string>();
  for (const statement of source.statements) {
    collectStatementNames(statement, file, srcDir, clientFiles, names);
  }
  return names;
}

/**
 * import がクライアント由来ならローカル名を足す
 *
 * @param statement 文
 * @param file 検査対象
 * @param srcDir web/src
 * @param clientFiles use client のファイル
 * @param names 収集先
 */
function collectStatementNames(
  statement: ts.Statement,
  file: string,
  srcDir: string,
  clientFiles: ReadonlySet<string>,
  names: Set<string>,
): void {
  if (!ts.isImportDeclaration(statement) || !statement.importClause) return;
  if (statement.importClause.isTypeOnly) return;
  if (!isClientSpecifier(statement, file, srcDir, clientFiles)) return;
  collectImportedNames(statement.importClause, names);
}

/**
 * import 先が use client か
 *
 * @param statement import 文
 * @param file 検査対象
 * @param srcDir web/src
 * @param clientFiles use client のファイル
 */
function isClientSpecifier(
  statement: ts.ImportDeclaration,
  file: string,
  srcDir: string,
  clientFiles: ReadonlySet<string>,
): boolean {
  if (!ts.isStringLiteral(statement.moduleSpecifier)) return false;
  const resolved = resolveModule(file, srcDir, statement.moduleSpecifier.text);
  return resolved !== null && clientFiles.has(resolved);
}

/**
 * 値 import のローカル名を集める
 *
 * @param clause import 句
 * @param names 収集先
 */
function collectImportedNames(
  clause: ts.ImportClause,
  names: Set<string>,
): void {
  if (clause.name) names.add(clause.name.text);
  const bindings = clause.namedBindings;
  if (!bindings) return;
  if (ts.isNamespaceImport(bindings)) {
    names.add(bindings.name.text);
    return;
  }
  collectNamedImports(bindings, names);
}

/**
 * 名前付き import の値だけを集める
 *
 * @param bindings 名前付き import
 * @param names 収集先
 */
function collectNamedImports(
  bindings: ts.NamedImports,
  names: Set<string>,
): void {
  for (const element of bindings.elements) {
    if (!element.isTypeOnly) names.add(element.name.text);
  }
}

/**
 * クライアント由来の名前の呼び出しを返す
 *
 * @param source 解析済みソース
 * @param file 検査対象
 * @param names クライアント由来の名前
 */
function callsOf(
  source: ts.SourceFile,
  file: string,
  names: ReadonlySet<string>,
): RscBoundaryViolation[] {
  const found: RscBoundaryViolation[] = [];
  collectCalls(source, source, file, names, found);
  return found;
}

/**
 * ノード以下の呼び出しを集める
 *
 * @param node 起点
 * @param source 解析済みソース
 * @param file 検査対象
 * @param names クライアント由来の名前
 * @param found 収集先
 */
function collectCalls(
  node: ts.Node,
  source: ts.SourceFile,
  file: string,
  names: ReadonlySet<string>,
  found: RscBoundaryViolation[],
): void {
  pushCall(node, source, file, names, found);
  for (const child of node.getChildren(source)) {
    collectCalls(child, source, file, names, found);
  }
}

/**
 * このノードが違反呼び出しなら記録する
 *
 * @param node 対象ノード
 * @param source 解析済みソース
 * @param file 検査対象
 * @param names クライアント由来の名前
 * @param found 収集先
 */
function pushCall(
  node: ts.Node,
  source: ts.SourceFile,
  file: string,
  names: ReadonlySet<string>,
  found: RscBoundaryViolation[],
): void {
  if (!ts.isCallExpression(node)) return;
  const name = calledName(node.expression, names);
  if (name === null) return;
  const position = source.getLineAndCharacterOfPosition(node.getStart(source));
  found.push({ file, line: position.line + 1, name });
}

/**
 * 呼び出し対象がクライアント由来ならその名前
 *
 * @param expression 呼び出し式
 * @param names クライアント由来の名前
 */
function calledName(
  expression: ts.Expression,
  names: ReadonlySet<string>,
): string | null {
  if (ts.isIdentifier(expression) && names.has(expression.text)) {
    return expression.text;
  }
  if (!ts.isPropertyAccessExpression(expression)) return null;
  if (!ts.isIdentifier(expression.expression)) return null;
  if (!names.has(expression.expression.text)) return null;
  return expression.name.text;
}

/**
 * エイリアスと相対 import をソースファイルへ解決する
 *
 * @param fromFile 参照元
 * @param srcDir web/src
 * @param specifier import 文字列
 */
export function resolveModule(
  fromFile: string,
  srcDir: string,
  specifier: string,
): string | null {
  const base = moduleBase(fromFile, srcDir, specifier);
  if (base === null) return null;
  return existingSource(base);
}

/**
 * import 文字列をファイル基底パスにする
 *
 * @param fromFile 参照元
 * @param srcDir web/src
 * @param specifier import 文字列
 */
function moduleBase(
  fromFile: string,
  srcDir: string,
  specifier: string,
): string | null {
  if (specifier.startsWith('@/')) return join(srcDir, specifier.slice(2));
  if (specifier.startsWith('.')) return resolve(dirname(fromFile), specifier);
  return null;
}

/**
 * 実在するソースファイルを返す
 *
 * @param base 拡張子なしの基底パス
 */
function existingSource(base: string): string | null {
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ];
  for (const candidate of candidates) {
    if (isFile(candidate)) return candidate;
  }
  return null;
}

/**
 * ファイルが存在するか
 *
 * @param path 候補パス
 */
function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/**
 * ディレクティブ先頭の use client を見る
 *
 * @param source 解析済みソース
 */
function hasUseClient(source: ts.SourceFile): boolean {
  for (const statement of source.statements) {
    if (!ts.isExpressionStatement(statement)) return false;
    if (!ts.isStringLiteral(statement.expression)) return false;
    return statement.expression.text === 'use client';
  }
  return false;
}

/**
 * TypeScript として読む
 *
 * @param file ソースパス
 */
export function parseSource(file: string): ts.SourceFile {
  return ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}
