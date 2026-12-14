/** Tells the browser whether the optional Google Photorealistic 3D Tiles mode is available. Off unless CESIUM_ION_TOKEN is set in .env.local. */
export const dynamic = 'force-dynamic';
export function GET() {
  const token = process.env.CESIUM_ION_TOKEN?.trim();
  // Cesium ion tokens are designed for browser use; restrict yours to your site's URL in the ion dashboard.
  return Response.json(token ? { enabled: true, token, assetId: process.env.CESIUM_ION_ASSET_ID || '2275207' } : { enabled: false });
}
