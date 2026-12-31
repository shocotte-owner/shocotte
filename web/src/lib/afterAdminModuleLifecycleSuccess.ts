/**
 * モジュール lifecycle 成功後に管理シェルを揃える
 *
 * 有効化などで nav が増えるとき、layout refresh だけでは辞書が古いままになり
 * `ui.nav.*` が生表示になる。辞書再取得を先に行う
 *
 * @param options.refreshAdminShell layout／nav 再合成が要るか
 * @param options.reloadTranslations 管理辞書の再取得
 * @param options.refreshShell Next の router.refresh
 */
export async function afterAdminModuleLifecycleSuccess(options: {
  refreshAdminShell: boolean;
  reloadTranslations: () => Promise<void>;
  refreshShell: () => void;
}): Promise<void> {
  if (!options.refreshAdminShell) {
    return;
  }

  await options.reloadTranslations();
  options.refreshShell();
}
