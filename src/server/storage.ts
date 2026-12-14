import fs from 'node:fs/promises';
import path from 'node:path';

/** Where big files live. Local disk by default (gitignored ./local-assets); S3/R2 adapter slot for later. */
export interface Storage {
  put(key: string, data: Buffer, contentType?: string): Promise<string>; // returns a URL the browser can load
  get(key: string): Promise<{ data: Buffer; contentType: string } | null>;
}
const ROOT = path.join(process.cwd(), 'local-assets');
const TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary' };

export class LocalStorage implements Storage {
  private safe(key: string) { const p = path.join(ROOT, key); if (!p.startsWith(ROOT)) throw new Error('bad key'); return p; }
  async put(key: string, data: Buffer) { const p = this.safe(key); await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, data); return `/api/files/${key}`; }
  async get(key: string) {
    try { const p = this.safe(key); return { data: await fs.readFile(p), contentType: TYPES[path.extname(p).toLowerCase()] ?? 'application/octet-stream' }; } catch { return null; }
  }
}
/** TODO(next): S3Storage using @aws-sdk/client-s3 with S3_ENDPOINT (Cloudflare R2). Same interface, presigned URLs from put(). */
export class S3Storage implements Storage {
  async put(): Promise<string> { throw new Error('S3/R2 storage not implemented yet — set HEARTH_STORAGE=local'); }
  async get(): Promise<null> { throw new Error('S3/R2 storage not implemented yet'); }
}
export const storage: Storage = process.env.HEARTH_STORAGE === 's3' ? new S3Storage() : new LocalStorage();
