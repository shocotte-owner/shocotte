/**
 * MCP 共有ゲート用の IP 解決・許可判定
 */

/** ループバック Host を 127.0.0.1 とみなすフラグ */
function isMcpTrustLoopbackHostEnabled(): boolean {
  return process.env.SHOCOTTE_MCP_TRUST_LOOPBACK_HOST === '1';
}

/**
 * リクエストからクライアント IP を解決する（信頼プロキシの X-Forwarded-For 先頭）
 *
 * @param request 受信リクエスト
 */
export function resolveClientIp(request: Request): string | null {
  if (isMcpTrustLoopbackHostEnabled()) {
    const loopbackIp = resolveLoopbackIpFromRequest(request);
    if (loopbackIp !== null) {
      return loopbackIp;
    }
  }

  return resolveClientIpFromForwardedHeaders(request);
}

/**
 * クライアント IP が許可リストに含まれるか
 *
 * @param clientIp クライアント IP
 * @param allowedIps 許可エントリ（完全一致または IPv4 CIDR）
 */
export function isIpAllowed(clientIp: string, allowedIps: string[]): boolean {
  const normalizedClient = normalizeIp(clientIp);

  return allowedIps.some((entry) => ipMatchesEntry(normalizedClient, entry));
}

/**
 * X-Forwarded-For / X-Real-IP からクライアント IP を解決する
 *
 * @param request 受信リクエスト
 */
function resolveClientIpFromForwardedHeaders(request: Request): string | null {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded !== null && forwarded.trim() !== '') {
    const first = forwarded.split(',')[0]?.trim() ?? '';
    if (first !== '') {
      return normalizeIp(first);
    }
  }

  const realIp = request.headers.get('x-real-ip')?.trim() ?? '';
  if (realIp !== '') {
    return normalizeIp(realIp);
  }

  return null;
}

/**
 * リクエスト URL / Host ヘッダーからループバック接続か判定する
 *
 * @param request 受信リクエスト
 */
function resolveLoopbackIpFromRequest(request: Request): string | null {
  const hostCandidates: string[] = [];

  try {
    hostCandidates.push(new URL(request.url).hostname);
  } catch {
    // request.url が不正なときは Host のみ見る
  }

  const hostHeader = request.headers.get('host')?.split(':')[0]?.trim() ?? '';
  if (hostHeader !== '') {
    hostCandidates.push(hostHeader);
  }

  for (const host of hostCandidates) {
    if (isLoopbackHost(host)) {
      return '127.0.0.1';
    }
  }

  return null;
}

/**
 * ループバック系ホスト名か
 *
 * @param host ホスト名
 */
function isLoopbackHost(host: string): boolean {
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

/**
 * IPv6 ループバックを正規化する
 *
 * @param ip 入力 IP
 */
function normalizeIp(ip: string): string {
  if (ip === '::ffff:127.0.0.1') {
    return '127.0.0.1';
  }

  return ip;
}

/**
 * 単一許可エントリとの一致判定
 *
 * @param clientIp クライアント IP
 * @param entry 許可エントリ
 */
function ipMatchesEntry(clientIp: string, entry: string): boolean {
  if (!entry.includes('/')) {
    return clientIp === entry;
  }

  const [network, prefixLengthRaw] = entry.split('/');
  const prefixLength = Number(prefixLengthRaw);

  if (
    network === undefined ||
    prefixLengthRaw === undefined ||
    Number.isNaN(prefixLength) ||
    prefixLength < 0 ||
    prefixLength > 32
  ) {
    return false;
  }

  if (!isIpv4(clientIp) || !isIpv4(network)) {
    return false;
  }

  if (prefixLength === 0) {
    return true;
  }

  const clientInt = ipv4ToInt(clientIp);
  const networkInt = ipv4ToInt(network);
  const mask = (0xffff_ffff << (32 - prefixLength)) >>> 0;

  return (clientInt & mask) === (networkInt & mask);
}

/**
 * IPv4 文字列か
 *
 * @param value 判定対象
 */
function isIpv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4) {
    return false;
  }

  return parts.every((part) => {
    if (!/^\d+$/.test(part)) {
      return false;
    }

    const octet = Number(part);
    return octet >= 0 && octet <= 255;
  });
}

/**
 * IPv4 を 32bit 整数に変換する
 *
 * @param ip IPv4 文字列
 */
function ipv4ToInt(ip: string): number {
  const [a, b, c, d] = ip.split('.').map((part) => Number(part));

  return (((a << 24) | (b << 16) | (c << 8) | d) >>> 0) as number;
}
