import {
  buildProtectedResourceMetadata,
  loadAuthorizationServerIssuer,
} from '@/lib/mcpOAuthMetadata';

/**
 * protected resource metadata route の引数
 */
interface ProtectedResourceMetadataRouteContext {
  params: Promise<{ resource: string }>;
}

/**
 * RFC 9728 protected resource metadata を返す
 *
 * @param _request 受信リクエスト
 * @param context route 引数
 */
export async function GET(
  _request: Request,
  context: ProtectedResourceMetadataRouteContext,
): Promise<Response> {
  const { resource } = await context.params;
  let authorizationServer: string;
  try {
    authorizationServer = await loadAuthorizationServerIssuer();
  } catch {
    return new Response('Service Unavailable', { status: 503 });
  }

  const metadata = buildProtectedResourceMetadata(resource, {
    authorizationServer,
  });
  if (metadata === null) {
    return new Response('Not Found', { status: 404 });
  }

  return Response.json(metadata, {
    headers: {
      'Cache-Control': 'public, max-age=300',
    },
  });
}
