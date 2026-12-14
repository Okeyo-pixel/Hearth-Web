'use client';
import { useState } from 'react';
import type { Unit } from '@/types/leasing';
import { kes } from '@/lib/format';

/** Monthly lease = (base + service) x area + bays x bay rate, optional +16% VAT. Sample inputs. */
export function LeaseCalculator({ u, units = 'sqm' }: { u: Unit; units?: 'sqm' | 'sqft' }) {
  const [bays, setBays] = useState(2), [vat, setVat] = useState(true);
  const rent = (u.baseRentSqFt + u.serviceSqFt) * u.areaSqFt, park = bays * u.parkingBayKES, net = rent + park, total = vat ? net * 1.16 : net;
  return (
    <div className="calc">
      <h4>Monthly lease estimate <span className="sample">SAMPLE</span></h4>
      <div className="calc-row"><span>Rent + service ({units === 'sqm'
        ? `${Math.round(u.allInSqFt * 10.7639).toLocaleString('en-KE')} KES/sqm × ${Math.round(u.areaSqFt / 10.7639).toLocaleString('en-KE')} sqm`
        : `${u.allInSqFt} KES/sqft × ${u.areaSqFt.toLocaleString('en-KE')} sqft`})</span><b>{kes(rent)}</b></div>
      <div className="calc-row"><span>Parking <input type="number" min={0} max={50} value={bays} onChange={(e) => setBays(Math.max(0, +e.target.value || 0))} aria-label="Parking bays" /> bays × {kes(u.parkingBayKES)}</span><b>{kes(park)}</b></div>
      <label className="calc-row"><span><input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> Include 16% VAT</span><b>{kes(total - net)}</b></label>
      <div className="calc-total"><span>Total / month</span><b>{kes(total)}</b></div>
    </div>
  );
}
