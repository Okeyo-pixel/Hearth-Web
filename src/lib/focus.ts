import { heroById, listingsFor } from './data';
import { useApp } from './store';

/** Select a listed building and fly the camera to it. Used by tower click, pin click and the building list. */
export function focusBuilding(id: string) {
  const l = heroById(id), has = listingsFor(id), { select, flyTo } = useApp.getState();
  select(id, has[0]?.floor ?? null);
  const xs = l.fp.map((q) => q[0]), zs = l.fp.map((q) => q[1]), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  const d = Math.max(240, l.h * 2.1, span * 2.4); // far enough that the whole building is framed, never a wall filling the screen
  flyTo({ pos: [l.x + d * 0.6, l.h * 0.8 + 60, l.z + d * 0.9], target: [l.x, l.h * 0.55, l.z], dur: 1.2 });
}
