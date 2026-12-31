import { notFound } from 'next/navigation';

/**
 * 管理パネルに無い複数セグメント path。
 * 単一セグメントの未知は `(auth)/[loginSegment]` が `notFound()` する。
 * いずれも `admin/not-found` → ダッシュボードへ
 */
export default function AdminMissingPathPage() {
  notFound();
}
