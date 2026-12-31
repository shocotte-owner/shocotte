/** 管理一覧の表示順移動種別 */
export type AdminOrderMove = 'up' | 'down' | 'first' | 'last';

/** ID を移動し、移動先ページを返す */
export function moveAdminOrder(
  orderedIds: number[],
  id: number,
  move: AdminOrderMove,
  perPage: number,
): { orderedIds: number[]; page: number } | null {
  const from = orderedIds.indexOf(id);
  if (from < 0) {
    return null;
  }

  const to =
    move === 'first'
      ? 0
      : move === 'last'
        ? orderedIds.length - 1
        : from + (move === 'up' ? -1 : 1);
  if (to < 0 || to >= orderedIds.length || to === from) {
    return null;
  }

  const next = [...orderedIds];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);

  return {
    orderedIds: next,
    page: Math.floor(to / Math.max(1, perPage)) + 1,
  };
}
