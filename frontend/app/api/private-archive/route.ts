/**
 * 로컬 개발 전용: 비공개 아카이브를 같은 PC의 브라우저에 넘긴다.
 * - production(next build/start, 배포)에서는 항상 404. 데이터는 빌드 결과물에 들어가지 않는다.
 * - 127.0.0.1 / localhost 요청만 받는다.
 * - ATLAS_PRIVATE_DIR이 없으면 404 → 화면은 공개 데이터만으로 동작한다.
 */
import { loadPrivateArchive } from '@/lib/archive/private-load.server';

export const dynamic = 'force-dynamic';

const LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/;

export async function GET(req: Request) {
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const host = req.headers.get('host') ?? '';
  if (!LOCAL.test(host)) return new Response('Not found', { status: 404 });
  const data = loadPrivateArchive();
  if (!data) return new Response('Not found', { status: 404 });
  return Response.json(data, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
