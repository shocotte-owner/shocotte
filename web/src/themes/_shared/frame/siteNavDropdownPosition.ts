/** プルダウン座標の算出オプション */
export type SiteNavDropdownMeasureOptions = {
  /** 下部固定ナビ向けの上向き */
  preferUpward?: boolean;
  /** 下向き時の基準 Y（ナビ行下端など）。未指定時は trigger 下端 */
  panelTop?: number;
};

/** プルダウンパネルの viewport 座標 */
export type SiteNavPanelPosition = {
  top?: number;
  bottom?: number;
  left: number;
  maxHeight: number;
};

const GAP = 8;
const VIEWPORT_PADDING = 8;
const PANEL_MAX_WIDTH = 256;

/** トリガー左端を viewport 内に収める */
function clampLeft(left: number): number {
  const maxLeft = window.innerWidth - PANEL_MAX_WIDTH - VIEWPORT_PADDING;

  return Math.min(
    Math.max(VIEWPORT_PADDING, left),
    Math.max(VIEWPORT_PADDING, maxLeft),
  );
}

/** トリガー要素の位置から fixed パネル座標を算出する */
export function measureSiteNavPanelPosition(
  trigger: HTMLElement,
  options: SiteNavDropdownMeasureOptions = {},
): SiteNavPanelPosition {
  const { preferUpward = false, panelTop } = options;
  const rect = trigger.getBoundingClientRect();
  const spaceAbove = rect.top - VIEWPORT_PADDING - GAP;
  const spaceBelow =
    window.innerHeight - (panelTop ?? rect.bottom) - VIEWPORT_PADDING - GAP;
  const left = clampLeft(rect.left);

  if (preferUpward) {
    return {
      left,
      bottom: window.innerHeight - rect.top + GAP,
      maxHeight: Math.max(0, spaceAbove),
    };
  }

  return {
    left,
    top: (panelTop ?? rect.bottom) + GAP,
    maxHeight: Math.max(0, spaceBelow),
  };
}
