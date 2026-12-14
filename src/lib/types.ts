import type { FitOut, Unit } from '../types/leasing';
export type Pt = [number, number];
export type OsmBuilding = { id: number; name?: string; h: number | null; fp: Pt[] };
export type OsmRoad = { name?: string; cls: string; oneway: boolean; pts: Pt[] };
export type Hero = { id: string; name: string; osmId: number; fallbackH: number; x: number; z: number; h: number; fp: Pt[] };
export type Listing = {
  id: string; buildingId: string; node: string; address: string; floor: number; nla: number;
  fitOut: FitOut; rentPerSqm: number; serviceChargePerSqm: number;
  parking: string; amenities: string[]; suite: string; sample: true; rentBasis: 'indicative'; unit?: Unit;
};
export type TimeOfDay = 'day' | 'golden' | 'evening' | 'night';
export type Cam = { pos: [number, number, number]; target: [number, number, number]; dur?: number };

/** Walkthrough pipeline job (server side). */
export type JobStage = 'queued' | 'ingest' | 'reconstruct' | 'camera-path' | 'render' | 'done' | 'error';
export type CameraShot = { photo: number; move: 'push-in' | 'pull-out' | 'pan-left' | 'pan-right' | 'rise'; seconds: number; prompt: string };
export type Job = {
  id: string; listingId: string; provider: { video: string; mesh: string };
  stage: JobStage; progress: number; message: string;
  photos: string[];            // URLs of the stills (enhanced if an enhancer ran)
  originalPhotos?: string[];   // untouched uploads, kept for comparison
  cameraPlan: CameraShot[];
  videoUrl?: string;           // provider clip; absent => browser renders a Ken-Burns cut from stills
  meshUrl?: string;            // GLB/splat from the mesh provider
  error?: string;
};
