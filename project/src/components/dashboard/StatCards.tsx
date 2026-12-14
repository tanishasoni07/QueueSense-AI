import { Building2, Radio, Layers, Info } from 'lucide-react';
import type { CampusStats } from '@/lib/types';
import { CAMPUS_BUILDINGS } from '@/lib/campusData';
import { CROWD_COLORS, CROWD_THRESHOLDS } from '@/lib/types';

const cardCls =
  'rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-xl transition hover:border-white/20';

export function StatCards({ stats }: { stats: CampusStats }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div className={cardCls}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Registered buildings</p>
          <Building2 className="h-4 w-4 text-cyan-400/70" />
        </div>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-100">{stats.totalBuildings}</p>
        <p className="mt-1 text-xs text-slate-500">{stats.totalFloors} floors with QR codes</p>
      </div>
      <div className={cardCls}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Active check-ins</p>
          <Radio className="h-4 w-4 animate-pulse text-emerald-400/80" />
        </div>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-300">{stats.activeCheckIns}</p>
        <p className="mt-1 text-xs text-slate-500">voluntary QR check-ins, live</p>
      </div>
      <div className={cardCls}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Buildings with activity</p>
          <Layers className="h-4 w-4 text-yellow-400/70" />
        </div>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-100">
          {stats.checkedInBuildings}
          <span className="text-base text-slate-500">/{stats.totalBuildings}</span>
        </p>
        <p className="mt-1 text-xs text-slate-500">at least one active check-in</p>
      </div>
      <div className={cardCls}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">High-activity floors</p>
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
        </div>
        <p className="mt-2 text-3xl font-semibold tabular-nums text-red-400">
          {stats.floors.filter((f) => f.level === 'high').length}
        </p>
        <p className="mt-1 text-xs text-slate-500">more than {CROWD_THRESHOLDS.moderate} active check-ins each</p>
      </div>
    </div>
  );
}

export function BuildingDistribution({ stats }: { stats: CampusStats }) {
  const max = Math.max(1, ...stats.byBuilding.map((b) => b.activeCheckIns));
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl">
      <h3 className="font-semibold text-slate-100">Crowd distribution by building</h3>
      <p className="mt-1 text-xs text-slate-500">Active QR check-ins per building right now.</p>
      <div className="mt-5 space-y-3">
        {CAMPUS_BUILDINGS.map((b) => {
          const entry = stats.byBuilding.find((s) => s.buildingId === b.id);
          const count = entry?.activeCheckIns ?? 0;
          const level = entry?.level ?? 'low';
          const color = CROWD_COLORS[level].hex;
          return (
            <div key={b.id} className="flex items-center gap-3">
              <span className="w-32 shrink-0 truncate text-xs text-slate-400">{b.shortName}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.max(count > 0 ? 6 : 0, (count / max) * 100)}%`, backgroundColor: color, boxShadow: count > 0 ? `0 0 12px ${color}66` : 'none' }}
                />
              </div>
              <span className="w-6 text-right text-xs font-medium tabular-nums text-slate-300">{count}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-start gap-2 rounded-lg border border-cyan-400/20 bg-cyan-500/5 p-3">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/80" />
        <p className="text-xs leading-relaxed text-slate-400">
          QR check-ins only count students who scanned voluntarily. They do <strong className="text-slate-300">not</strong> measure every person physically present on a floor.
        </p>
      </div>
    </div>
  );
}

export function FloorActivity({ stats }: { stats: CampusStats }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl">
      <h3 className="font-semibold text-slate-100">Floor-wise crowd activity</h3>
      <p className="mt-1 text-xs text-slate-500">Every registered floor, colored by current activity level.</p>
      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CAMPUS_BUILDINGS.map((b) => (
          <div key={b.id} className="rounded-xl border border-white/5 bg-slate-950/50 p-3">
            <p className="text-xs font-medium text-slate-300">{b.shortName}</p>
            <div className="mt-2 space-y-1.5">
              {b.floors.map((f) => {
                const occ = stats.floors.find((x) => x.floorId === f.id);
                const level = occ?.level ?? 'low';
                return (
                  <div key={f.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-500">{f.name}</span>
                    <span className={`flex shrink-0 items-center gap-1.5 ${CROWD_COLORS[level].tailwind}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      <span className="tabular-nums">{occ?.activeCheckIns ?? 0}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
      {(['low', 'moderate', 'high'] as const).map((l) => (
        <span key={l} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CROWD_COLORS[l].hex }} />
          {CROWD_COLORS[l].label}
        </span>
      ))}
    </div>
  );
}
