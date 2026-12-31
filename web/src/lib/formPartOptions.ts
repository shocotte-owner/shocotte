/**
 * 選択肢 textarea → 配列（編集中は空行を残す）
 * Enter 直後の空行を filter で捨てると行が増えない
 */
export function optionsFromTextarea(text: string): string[] {
  return text.split('\n');
}

/**
 * 選択肢配列 → textarea 表示用
 */
export function optionsToTextarea(options: string[]): string {
  return options.join('\n');
}
