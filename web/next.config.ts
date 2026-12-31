import type { NextConfig } from 'next';

/**
 * 同一オリジン運用: Next(3000) が Laravel コアへ /api・/sanctum・/storage をプロキシする。
 * これにより SPA(管理画面)と公開SSRの双方が Cookie(Sanctum stateful)を共有できる。
 * ログインは管理(/api/admin/login)・会員(/api/member/login)とも /api/* 経由
 */
const CORE_ORIGIN = process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000';

const nextConfig: NextConfig = {
  // 分離ビルド時は作業用ソースをトレースのルートにする
  outputFileTracingRoot: process.env.SHOCOTTE_THEME_BUILD_ROOT,
  // localhost / 127.0.0.1 混在時の dev HMR ブロックを防ぐ
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  // isomorphic-dompurify（SSR）が jsdom を Node 側で解決できるようにする
  serverExternalPackages: ['jsdom', 'isomorphic-dompurify'],
  /**
   * /api リライト（Laravel プロキシ）のリクエストボディ上限。
   * 既定 10MB だと multipart が切れ、PHP が HTML Warning を本文に混ぜる。
   * Core の php.ini（2G）と揃え、プロキシ側で先に切らない。
   */
  experimental: {
    proxyClientMaxBodySize: '2gb',
  },
  /** Laravel コアへの API・Sanctum・storage プロキシ設定 */
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${CORE_ORIGIN}/api/:path*` },
      {
        source: '/sanctum/:path*',
        destination: `${CORE_ORIGIN}/sanctum/:path*`,
      },
      {
        source: '/storage/:path*',
        destination: `${CORE_ORIGIN}/storage/:path*`,
      },
    ];
  },
};

export default nextConfig;
