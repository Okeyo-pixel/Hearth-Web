export type Landmark = {
  id: string; name: string; x: number; z: number; w: number; d: number; h: number;
  shape?: 'kicc'; color: string;
};
export type Road = { name: string; w: number; major?: boolean; pts: [number, number][] };
export type Listing = {
  id: string; buildingId: string; node: string; address: string; floor: number; nla: number;
  fitOut: "Fitted" | "Shell & Core"; sample: true; rentPerSqm: number; serviceChargePerSqm: number;
  parking: string; amenities: string[]; suite: string;
};
export type TimeOfDay = 'day' | 'golden' | 'evening' | 'night';
export type Cam = { pos: [number, number, number]; target: [number, number, number]; dur?: number };

/** Walkthrough pipeline job (server-side). */
export type JobStage = 'queued' | 'ingest' | 'reconstruct' | 'camera-path' | 'render' | 'done' | 'error';
export type Job = {
  id: string; listingId: string; provider: string; stage: JobStage; progress: number; message: string;
  photos: string[];            // URLs of stills
  cameraPlan: CameraShot[];    // used by the in-browser renderer and as prompts for AI providers
  videoUrls: string[];         // provider-rendered clips (empty => render in browser)
  meshUrl?: string;            // optional GLB from an image-to-3D provider
  error?: string;
};
export type CameraShot = { photo: number; move: 'push-in' | 'pull-out' | 'pan-left' | 'pan-right' | 'rise'; seconds: number; prompt: string };
