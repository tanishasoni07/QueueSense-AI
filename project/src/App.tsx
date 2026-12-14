import { useState } from 'react';
import { GraduationCap, Map, ScanLine, QrCode, BarChart3, Radar } from 'lucide-react';
import { CrowdProvider } from '@/lib/CrowdContext';
import { useCrowd } from '@/lib/useCrowd';
import TwinView from '@/components/TwinView';
import QrScanner from '@/components/QrScanner';
import QrGenerator from '@/components/QrGenerator';
import DataDisclaimer from '@/components/DataDisclaimer';
import { StatCards, BuildingDistribution, FloorActivity } from '@/components/dashboard/StatCards';
import { HourlyHistoryChart, WeeklyHistoryChart, ForecastChart } from '@/components/dashboard/Charts';

type Tab = 'twin' | 'scan' | 'generate' | 'analytics';

const TABS: { id: Tab; label: string; icon: typeof Map }[] = [
  { id: 'twin', label: 'Digital Twin', icon: Map },
  { id: 'scan', label: 'QR Check-in', icon: ScanLine },
  { id: 'generate', label: 'QR Generator', icon: QrCode },
  { id: 'analytics', label: 'Dashboard & Forecast', icon: BarChart3 },
];

function LiveBadge() {
  const { stats } = useCrowd();
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/70 px-3 py-1.5 text-xs backdrop-blur">
      <Radar className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
      <span className="tabular-nums text-slate-300">{stats.activeCheckIns}</span>
      <span className="text-slate-500">active</span>
    </div>
  );
}

function Shell() {
  const [tab, setTab] = useState<Tab>('twin');
  const { stats } = useCrowd();

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-200">
      {/* ambient background glows */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-emerald-500/8 blur-[120px]" />
      </div>

      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#070b14]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-emerald-500/10">
              <GraduationCap className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
                QueueSense AI
              </h1>
              <p className="text-[11px] text-slate-500">
                Smart Campus Location & Crowd Intelligence · LCIT Group of Institutions (demo)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <LiveBadge />
            <nav className="flex rounded-xl border border-white/10 bg-slate-900/70 p-1 backdrop-blur">
              {TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                    tab === id
                      ? 'bg-cyan-500/15 text-cyan-300 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {tab === 'twin' && <TwinView onGoScan={() => setTab('scan')} />}
        {tab === 'scan' && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
            <QrScanner />
            <DataDisclaimer />
          </div>
        )}
        {tab === 'generate' && (
          <div className="space-y-6">
            <QrGenerator />
            <DataDisclaimer />
          </div>
        )}
        {tab === 'analytics' && (
          <div className="space-y-6">
            <StatCards stats={stats} />
            <div className="grid gap-6 lg:grid-cols-2">
              <BuildingDistribution stats={stats} />
              <FloorActivity stats={stats} />
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <HourlyHistoryChart />
              <ForecastChart />
            </div>
            <WeeklyHistoryChart />
            <DataDisclaimer />
          </div>
        )}
      </main>

      <footer className="relative border-t border-white/5 py-6 text-center text-xs text-slate-600">
        QueueSense AI demo · All campus locations and crowd data are simulated placeholders · Not affiliated with LCIT Group of Institutions
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <CrowdProvider>
      <Shell />
    </CrowdProvider>
  );
}
