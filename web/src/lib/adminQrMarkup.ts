/**
 * ローカル生成の SVG だけを描画できる断片にする
 *
 * @param svg サーバーが返した QR
 */
export function adminQrMarkup(svg: string | null | undefined): string | null {
  if (svg === null || svg === undefined) {
    return null;
  }
  if (svg.includes('<script')) {
    return null;
  }
  const start = svg.indexOf('<svg');
  const end = svg.lastIndexOf('</svg>');
  if (start < 0 || end < start) {
    return null;
  }

  return svg.slice(start, end + '</svg>'.length);
}
