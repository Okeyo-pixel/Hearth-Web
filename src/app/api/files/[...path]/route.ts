import { storage } from '@/server/storage';
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const f = await storage.get((await params).path.join('/'));
  return f ? new Response(new Uint8Array(f.data), { headers: { 'content-type': f.contentType, 'cache-control': 'private, max-age=3600' } }) : new Response('not found', { status: 404 });
}
