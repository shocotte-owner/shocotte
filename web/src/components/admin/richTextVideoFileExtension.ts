import { Node, mergeAttributes } from '@tiptap/core';

/** video 要素から src を取得する */
function parseVideoSrc(element: HTMLElement): string | null {
  return element.getAttribute('src');
}

/** video 要素から title を取得する */
function parseVideoTitle(element: HTMLElement): string | null {
  return element.getAttribute('title');
}

/** src 属性を HTML 出力用に整形する */
function renderVideoSrc(
  attributes: Record<string, unknown>,
): Record<string, string> {
  return typeof attributes.src === 'string' ? { src: attributes.src } : {};
}

/** title 属性を HTML 出力用に整形する */
function renderVideoTitle(
  attributes: Record<string, unknown>,
): Record<string, string> {
  return typeof attributes.title === 'string'
    ? { title: attributes.title }
    : {};
}

/** ノード属性を video 要素へ反映する */
function applyVideoNodeAttrs(
  video: HTMLVideoElement,
  attrs: Record<string, unknown>,
): void {
  const src = typeof attrs.src === 'string' ? attrs.src : '';
  if (video.getAttribute('src') !== src) {
    video.setAttribute('src', src);
  }

  const title = typeof attrs.title === 'string' ? attrs.title : '';
  if (title) {
    video.setAttribute('title', title);
  } else {
    video.removeAttribute('title');
  }
}

/** video 上のポインタイベントをエディタへ伝播させない */
function shouldStopVideoNodeEvent(
  video: HTMLVideoElement,
  event: Event,
): boolean {
  const target = event.target;
  return (
    target === video ||
    (target instanceof globalThis.Node && video.contains(target))
  );
}

/** ノード更新時に video 属性を同期する */
function updateRichTextVideoFileNodeView(
  video: HTMLVideoElement,
  updatedNode: {
    type: { name: string };
    attrs: Record<string, unknown>;
  },
): boolean {
  if (updatedNode.type.name !== 'videoFile') {
    return false;
  }

  applyVideoNodeAttrs(video, updatedNode.attrs);
  return true;
}

/** 再生 UI のポインタイベントをエディタへ伝播させない */
function richTextVideoFileStopEvent(
  video: HTMLVideoElement,
  event: Event,
): boolean {
  return shouldStopVideoNodeEvent(video, event);
}

/** NodeView の update ハンドラ */
function createRichTextVideoFileNodeUpdater(video: HTMLVideoElement) {
  return (updatedNode: {
    type: { name: string };
    attrs: Record<string, unknown>;
  }) => updateRichTextVideoFileNodeView(video, updatedNode);
}

/** NodeView の stopEvent ハンドラ */
function createRichTextVideoFileNodeStopEvent(video: HTMLVideoElement) {
  return (event: Event) => richTextVideoFileStopEvent(video, event);
}

/** エディタ内 video ノードの NodeView を生成する */
function createRichTextVideoFileNodeView({
  node,
}: {
  node: { attrs: Record<string, unknown> };
}) {
  const video = document.createElement('video');
  video.controls = true;
  video.preload = 'metadata';
  video.playsInline = true;
  video.className = 'rich-text-video-embed';

  applyVideoNodeAttrs(video, node.attrs);

  return {
    dom: video,
    update: createRichTextVideoFileNodeUpdater(video),
    stopEvent: createRichTextVideoFileNodeStopEvent(video),
  };
}

/** アップロード済み動画ファイル（mp4 / webm）の TipTap ノード */
export const RichTextVideoFile = Node.create({
  name: 'videoFile',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  /** ノード属性 */
  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: parseVideoSrc,
        renderHTML: renderVideoSrc,
      },
      title: {
        default: null,
        parseHTML: parseVideoTitle,
        renderHTML: renderVideoTitle,
      },
    };
  },

  /** HTML からのパース */
  parseHTML() {
    return [{ tag: 'video[src]' }];
  },

  /** 公開 HTML への出力 */
  renderHTML({ HTMLAttributes }) {
    return [
      'video',
      mergeAttributes(HTMLAttributes, {
        controls: true,
        preload: 'metadata',
        playsinline: true,
        class: 'rich-text-video-embed',
      }),
    ];
  },

  /**
   * エディタ内でも再生 UI（シーク・早送り）を使えるようにする。
   * atom ノードの既定挙動だと ProseMirror が pointer イベントを奪うため NodeView で止める。
   */
  addNodeView() {
    return createRichTextVideoFileNodeView;
  },
});
