import { Suspense, useState } from 'react';
import { lazy } from 'react';
import { Maximize2, Info, Loader2 } from 'lucide-react';
import { useCrowd } from '@/lib/useCrowd';
import { Legend } from '@/components/dashboard/StatCards';
import BuildingDetailDrawer from '@/components/BuildingDetailDrawer';
import SceneErrorBoundary from '@/components/SceneErrorBoundary';

const CampusTwinScene = lazy(() => import('@/components/three/CampusTwinScene'));

export default function TwinView({ onGoScan }: { onGoScan: () => void }) {
  const { stats } = useCrowd();
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="relative h-[calc(100vh-260px)] min-h-[440px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60">
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" /> Loading 3D digital twin…
            </div>
          }
        >
          <SceneErrorBoundary>
            <CampusTwinScene
              stats={stats}
              selectedBuildingId={selectedBuildingId}
              selectedFloorId={selectedFloorId}
              onSelectBuilding={setSelectedBuildingId}
              onSelectFloor={setSelectedFloorId}
            />
          </SceneErrorBoundary>
        </Suspense>

        <div className="pointer-events-none absolute left-4 top-4 z-10 space-y-3">
          <div className="pointer-events-auto rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-widest text-slate-500">LCIT-inspired campus twin · placeholder identifiers</p>
            <p className="mt-1 text-xs text-slate-400">Drag to rotate · scroll to zoom · select a building or floor</p>
            <div className="mt-2">
              <Legend />
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center pb-3">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-cyan-400/20 bg-slate-950/85 px-4 py-1.5 text-[11px] text-slate-400 backdrop-blur">
            <Info className="h-3.5 w-3.5 text-cyan-400/80" />
            Floor colors reflect QR check-in counts only — not physical headcount.
          </div>
        </div>

        <BuildingDetailDrawer
          buildingId={selectedBuildingId}
          floorId={selectedFloorId}
          onClose={() => {
            setSelectedBuildingId(null);
            setSelectedFloorId(null);
          }}
          onGoScan={onGoScan}
        />

        <Maximize2 className="pointer-events-none absolute right-4 top-4 z-10 h-4 w-4 text-slate-600" />
      </div>
    </div>
  );
}
