import { create } from 'zustand';
import type { Cam, Job, TimeOfDay } from './types';

type S = {
  tod: TimeOfDay; setTod: (t: TimeOfDay) => void;
  selected: string | null; floor: number | null;
  select: (id: string | null, floor?: number | null) => void;
  setFloor: (f: number) => void;
  hovered: string | null; setHovered: (id: string | null) => void;
  cam: (Cam & { n: number }) | null; flyTo: (c: Cam) => void;
  flyMode: boolean; setFlyMode: (b: boolean) => void;
  demo: boolean; setDemo: (b: boolean) => void;
  caption: { title: string; sub?: string } | null; setCaption: (c: S['caption']) => void;
  job: Job | null; setJob: (j: Job | null) => void;
  panel: 'none' | 'walkthrough'; setPanel: (p: S['panel']) => void;
};
export const useApp = create<S>((set) => ({
  tod: 'day', setTod: (tod) => set({ tod }),
  selected: null, floor: null,
  select: (selected, floor = null) => set({ selected, floor }),
  setFloor: (floor) => set({ floor }),
  hovered: null, setHovered: (hovered) => set({ hovered }),
  cam: null, flyTo: (c) => set((s) => ({ cam: { ...c, n: (s.cam?.n ?? 0) + 1 } })),
  flyMode: false, setFlyMode: (flyMode) => set({ flyMode }),
  demo: false, setDemo: (demo) => set({ demo }),
  caption: null, setCaption: (caption) => set({ caption }),
  job: null, setJob: (job) => set({ job }),
  panel: 'none', setPanel: (panel) => set({ panel }),
}));
