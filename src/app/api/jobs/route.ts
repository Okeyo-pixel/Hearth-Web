import { NextResponse } from 'next/server';
import { createJob } from '@/server/jobs';

export const runtime = 'nodejs';
const MAX = 12, MAX_BYTES = 15 * 1024 * 1024;

/** POST multipart: listingId + photos[] (jpg/png/webp). */
export async function POST(req: Request) {
  const form = await req.formData(), listingId = String(form.get('listingId') ?? '');
  const files = form.getAll('photos').filter((f): f is File => f instanceof File).slice(0, MAX);
  if (!files.length) return NextResponse.json({ error: 'Add at least one photo' }, { status: 400 });
  for (const f of files) if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > MAX_BYTES) return NextResponse.json({ error: `Unsupported or too large: ${f.name}` }, { status: 400 });
  try {
    const job = await createJob(listingId, await Promise.all(files.map(async (f) => ({ name: f.name, mime: f.type, data: Buffer.from(await f.arrayBuffer()) }))));
    return NextResponse.json(job);
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
