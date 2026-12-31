import { PageForm } from '@/components/admin/PageForm';

/** 新規固定ページフォームは常に動的レンダリング */
export const dynamic = 'force-dynamic';

/** 固定ページ新規作成 */
export default function NewPagePage() {
  return <PageForm />;
}
