'use client';

import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { adminHref } from '@/lib/adminPath';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { match } from 'ts-pattern';
import {
  AdminDeleteIcon,
  AdminDetailIcon,
  AdminEditIcon,
} from './AdminActionIcons';
import { adminButtonClass } from './AdminButton';

/** 管理画面でアイコン化する操作 */
export type AdminIconAction = 'edit' | 'delete' | 'detail';

/** 操作ごとの既定バリアント */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

/**
 * 操作ラベルの i18n キー
 *
 * @param action 操作種別
 */
function actionLabelKey(action: AdminIconAction): string {
  return match(action)
    .with('edit', () => 'ui.common.edit')
    .with('delete', () => 'ui.common.delete')
    .with('detail', () => 'ui.common.details')
    .exhaustive();
}

/**
 * 操作の見た目バリアント
 *
 * @param action 操作種別
 */
function actionVariant(action: AdminIconAction): ButtonVariant {
  return match(action)
    .with('edit', () => 'secondary' as const)
    .with('delete', () => 'danger' as const)
    .with('detail', () => 'secondary' as const)
    .exhaustive();
}

/**
 * 操作アイコン
 *
 * @param action 操作種別
 */
function actionIcon(action: AdminIconAction): ReactNode {
  return match(action)
    .with('edit', () => <AdminEditIcon />)
    .with('delete', () => <AdminDeleteIcon />)
    .with('detail', () => <AdminDetailIcon />)
    .exhaustive();
}

const iconActionClass = 'shrink-0 px-2.5 py-2';

/** 管理画面のアイコン操作ボタン（編集・削除・詳細） */
export function AdminIconActionButton({
  action,
  className = '',
  ...props
}: Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
  action: AdminIconAction;
}) {
  const { t } = useAdminI18n();
  const label = t(actionLabelKey(action));

  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      className={adminButtonClass(
        actionVariant(action),
        `${iconActionClass} ${className}`.trim(),
      )}
      aria-label={label}
      title={label}
    >
      {actionIcon(action)}
    </button>
  );
}

/** 管理画面のアイコン操作リンク（編集・詳細など） */
export function AdminIconActionLink({
  action,
  href,
  className = '',
}: {
  action: AdminIconAction;
  href: string;
  className?: string;
}) {
  const { t } = useAdminI18n();
  const basePath = useAdminBasePath();
  const label = t(actionLabelKey(action));

  return (
    <Link
      href={adminHref(href, basePath)}
      className={adminButtonClass(
        actionVariant(action),
        `${iconActionClass} ${className}`.trim(),
      )}
      aria-label={label}
      title={label}
    >
      {actionIcon(action)}
    </Link>
  );
}
