import { MapPin, Phone, Clock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { BtsPoint, BtsRegion } from '../types.ts';

interface PointsViewProps {
  points: BtsPoint[];
  regions: BtsRegion[];
  loading: boolean;
}

export function PointsView({ points, regions, loading }: PointsViewProps) {
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return points.filter((p) => {
      if (regionFilter !== 'all' && p.region !== regionFilter) return false;
      if (!q) return true;
      return [p.name, p.address, p.cityOrDistrict, p.regionLabel, p.phone]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [points, query, regionFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="BTS Cargo punkti, tuman yoki manzil qidirish..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {regions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setRegionFilter('all')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                regionFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Barcha hududlar
            </button>
            {regions.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRegionFilter(r.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  regionFilter === r.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm font-medium">BTS Cargo punktlari topilmadi</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            UzMyShopser backend ulanganidan so‘ng barcha yetkazib berish punktlari shu yerda ko‘rinadi.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((pt) => (
            <div key={String(pt.id)} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-semibold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">{pt.name}</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {pt.address || 'Manzil ko‘rsatilmagan'}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  {pt.cityOrDistrict && <span>{pt.cityOrDistrict}</span>}
                  {pt.hours && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {pt.hours}
                    </span>
                  )}
                  {pt.phone && (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Phone className="w-3.5 h-3.5" />
                      {pt.phone}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                ID: {String(pt.id)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
