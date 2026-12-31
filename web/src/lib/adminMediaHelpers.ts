/** mimeType が画像かどうか */
export function isAdminMediaImage(mimeType: string): boolean {
  return mimeType.trim().toLowerCase().startsWith('image/');
}

/** mimeType が動画かどうか */
export function isAdminMediaVideo(mimeType: string): boolean {
  return mimeType.trim().toLowerCase().startsWith('video/');
}

/** public disk 上のメディア URL */
export function adminMediaPublicUrl(path: string): string {
  return `/storage/${path}`;
}

/** プレースホルダ表示用の拡張子ラベル（例: document.pdf → PDF） */
export function adminMediaFileExtensionLabel(originalName: string): string {
  const dot = originalName.lastIndexOf('.');
  if (dot < 0 || dot === originalName.length - 1) {
    return '';
  }

  return originalName.slice(dot + 1).toUpperCase();
}

/** バイト数を人間可読にする（例: 1.5 KB） */
export function formatAdminMediaSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '—';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
