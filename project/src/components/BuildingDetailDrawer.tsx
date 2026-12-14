import { useState } from 'react';
import { X, Users, LogOut, QrCode, Camera, MapPin } from 'lucide-react';
import { CAMPUS_BUILDINGS } from '@/lib/campusData';
import { CROWD_COLORS, CHECKIN_TTL_MS } from '@/lib/types';
import { useCrowd } from '@/lib/useCrowd';

interface Props {
  buildingId: string | null;
  floorId: string | null;
  onClose: () => void;
  onGoScan: () => void;
}

export default function BuildingDetailDrawer({ buildingId, floorId, onClose, onGoScan }: Props) {
  const { stats, doCheckOut, checkedInFloorIds, checkIns } = useCrowd();
  const [codeVisible, setCodeVisible] = useState(false);
  if (!buildingId) return null;
  const building = CAMPUS_BUILDINGS.find((candidate) => candidate.id === buildingId);
  if (!building) return null;

  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 z-20 w-[min(420px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/92 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl">
      <div className="relative h-32 overflow-hidden">
        <img src={building.photo} alt={`${building.shortName} supplied campus reference`} className="h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/25 to-transparent" />
        <div className="absolute bottom-3 left-4 flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/75">
          <Camera className="h-3.5 w-3.5 text-cyan-300" /> Architectural reference
        </div>
        <button onClick={onClose} className="absolute right-3 top-3 rounded-lg border border-white/10 bg-slate-950/55 p-1.5 text-slate-200 transition hover:bg-white/10">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-white/5 p-4">
        <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-cyan-300/75">
          <MapPin className="h-3 w-3" /> Placeholder campus identifier
        </p>
        <h3 className="mt-1 font-semibold text-slate-100">{building.name}</h3>
        <p className="mt-1 font-mono text-xs text-cyan-300/80">Code: {building.code}</p>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{building.photoCaption}</p>
      </div>

      <div className="max-h-[300px] space-y-2 overflow-y-auto p-4">
        <p className="mb-2 text-[10px] uppercase tracking-widest text-slate-600">Selectable floors · QR activity only</p>
        {building.floors.map((floor) => {
          const occupancy = stats.floors.find((item) => item.floorId === floor.id);
          const level = occupancy?.level ?? 'low';
          const count = occupancy?.activeCheckIns ?? 0;
          const active = checkedInFloorIds.has(floor.id);
          const selected = floorId === floor.id;
          const myEntry = checkIns.find((entry) => entry.floorId === floor.id && entry.expiresAt > Date.now());
          return (
            <div key={floor.id} className={`rounded-xl border p-3 transition ${selected ? 'border-cyan-400/40 bg-cyan-500/5' : 'border-white/5 bg-slate-900/60'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-200">Floor {floor.number} — {floor.name}</p>
                  <p className="text-[10px] font-mono text-slate-500">{floor.qrCode}</p>
                </div>
                <span className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${CROWD_COLORS[level].tailwind} border-current/30`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" /> {count}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Users className="h-3 w-3" /> {count} active check-in{count === 1 ? '' : 's'}
                </div>
                {active && (
                  <button onClick={() => doCheckOut(floor.id)} className="flex items-center gap-1 rounded-md border border-red-400/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300 transition hover:bg-red-500/20">
                    <LogOut className="h-3 w-3" /> Check out
                  </button>
                )}
              </div>
              {myEntry && (
                <p className="mt-1.5 text-[10px] text-slate-600">
                  Auto check-out {Math.round(CHECKIN_TTL_MS / 60000)} min after scan, at {new Date(myEntry.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/5 p-4">
        <button onClick={onGoScan} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500/90 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-400">
          <QrCode className="h-4 w-4" /> Open scanner to check in
        </button>
        <button onClick={() => setCodeVisible((visible) => !visible)} className="mt-2 w-full rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-400 transition hover:bg-white/5">
          {codeVisible ? 'Hide' : 'Show'} demo QR codes for this building
        </button>
        {codeVisible && (
          <div className="mt-2 space-y-1">
            {building.floors.map((floor) => (
              <div key={floor.id} className="flex items-center justify-between rounded-md bg-slate-900/70 px-2.5 py-1.5 text-xs">
                <span className="text-slate-400">Floor {floor.number}</span>
                <span className="font-mono text-cyan-300">{floor.qrCode}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
