import { heroById, listingsFor } from './data';
import { useApp } from './store';

/** Select a listed building and fly the camera to it. Used by tower click, pin click and the building list. */
export function focusBuilding(id: string) {
  const l = heroById(id), has = listingsFor(id), { select, flyTo } = useApp.getState();
  select(id, has[0]?.floor ?? null);
  const d = Math.max(170, l.h * 1.7);
  flyTo({ pos: [l.x + d * 0.6, l.h * 0.7 + 30, l.z + d * 0.9], target: [l.x, l.h * 0.55, l.z], dur: 1.2 });
}
