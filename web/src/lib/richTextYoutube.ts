/** YouTube 動画 URL か（embed 挿入前のクライアント検証） */
export function isRichTextYoutubeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      return parsed.pathname.length > 1;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        return parsed.searchParams.has('v');
      }

      if (
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/shorts/')
      ) {
        return true;
      }

      if (parsed.pathname === '/playlist') {
        return parsed.searchParams.has('list');
      }
    }

    return false;
  } catch {
    return false;
  }
}
