import { NextResponse } from 'next/server';
import { getJob } from '@/server/jobs';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = getJob((await params).id);
  return job ? NextResponse.json(job) : NextResponse.json({ error: 'not found' }, { status: 404 });
}
