import { useMemo } from 'react';
import { TrendingUp, BarChart3, Sparkles } from 'lucide-react';
import { generateForecast, generateHourlyHistory, generateWeeklyHistory } from '@/lib/crowdEngine';

const cardCls = 'rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl';

function path(points: { x: number; y: number }[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function HourlyHistoryChart() {
  const data = useMemo(() => generateHourlyHistory(), []);
  const W = 560;
  const H = 200;
  const pad = { l: 30, r: 12, t: 12, b: 24 };
  const maxV = Math.max(...data.map((d) => d.activeEstimate)) * 1.15;
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / maxV) * (H - pad.t - pad.b);

  const checkPts = data.map((d, i) => ({ x: x(i), y: y(d.checkIns) }));
  const estPts = data.map((d, i) => ({ x: x(i), y: y(d.activeEstimate) }));
  const areaPts = `${path(checkPts)} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-slate-100">
            <BarChart3 className="h-4 w-4 text-cyan-400/80" />
            Historical crowd activity (today)
          </h3>
          <p className="mt-1 text-xs text-slate-500">Simulated sample data following a typical campus day rhythm.</p>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full">
        <defs>
          <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(maxV * f)} y2={y(maxV * f)} stroke="#1e293b" strokeWidth="1" />
            <text x={pad.l - 6} y={y(maxV * f) + 3} textAnchor="end" fontSize="9" fill="#475569">
              {Math.round(maxV * f)}
            </text>
          </g>
        ))}
        <path d={areaPts} fill="url(#histFill)" />
        <path d={path(estPts)} fill="none" stroke="#34d399" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />
        <path d={path(checkPts)} fill="none" stroke="#22d3ee" strokeWidth="2" />
        {checkPts.map((p, i) =>
          i % 3 === 0 ? <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="#22d3ee" /> : null
        )}
        {data.map((d, i) =>
          i % 3 === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="#475569">
              {d.hour}
            </text>
          ) : null
        )}
      </svg>
      <div className="mt-2 flex gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-cyan-400" />QR check-ins</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 border-b border-dashed border-emerald-400" />Estimated active (simulated)</span>
      </div>
    </div>
  );
}

export function WeeklyHistoryChart() {
  const data = useMemo(() => generateWeeklyHistory(), []);
  const max = Math.max(...data.map((d) => d.checkIns)) * 1.2;
  return (
    <div className={cardCls}>
      <h3 className="flex items-center gap-2 font-semibold text-slate-100">
        <BarChart3 className="h-4 w-4 text-cyan-400/80" />
        This week's check-in totals
      </h3>
      <p className="mt-1 text-xs text-slate-500">Simulated weekly volumes, Monday through Saturday.</p>
      <div className="mt-5 flex h-40 items-end gap-3">
        {data.map((d) => (
          <div key={d.day} className="group flex flex-1 flex-col items-center gap-2">
            <span className="text-xs tabular-nums text-slate-400 opacity-0 transition group-hover:opacity-100">{d.checkIns}</span>
            <div
              className="w-full rounded-t-md bg-gradient-to-t from-cyan-600/60 to-cyan-400/80 transition-all duration-500 group-hover:from-cyan-500/80"
              style={{ height: `${(d.checkIns / max) * 100}%` }}
            />
            <span className="text-xs text-slate-500">{d.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ForecastChart() {
  const history = useMemo(() => generateHourlyHistory(), []);
  const forecast = useMemo(() => generateForecast(history), [history]);
  const W = 560;
  const H = 210;
  const pad = { l: 30, r: 12, t: 12, b: 24 };
  const maxV = Math.max(...forecast.map((f) => f.upper)) * 1.15;
  const x = (i: number) => pad.l + (i / (forecast.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / maxV) * (H - pad.t - pad.b);

  const fPts = forecast.map((f, i) => ({ x: x(i), y: y(f.forecast) }));
  const bandPts = forecast.map((f, i) => ({ x: x(i), y: y(f.upper) }));
  const bandPts2 = [...forecast].map((f, i) => ({ x: x(i), y: y(f.lower) })).reverse();
  const bandPath = `${path(bandPts)} ${path(bandPts2).replace('M', 'L')} Z`;

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-slate-100">
            <Sparkles className="h-4 w-4 text-emerald-400/80" />
            AI crowd forecast (next hours)
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Weighted trend model over simulated check-in history, with confidence band. Placeholder forecast — not real predictions.
          </p>
        </div>
        <TrendingUp className="h-5 w-5 text-emerald-400/60" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full">
        <defs>
          <linearGradient id="fcBand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(maxV * f)} y2={y(maxV * f)} stroke="#1e293b" strokeWidth="1" />
            <text x={pad.l - 6} y={y(maxV * f) + 3} textAnchor="end" fontSize="9" fill="#475569">
              {Math.round(maxV * f)}
            </text>
          </g>
        ))}
        <path d={bandPath} fill="url(#fcBand)" />
        <path d={path(fPts)} fill="none" stroke="#34d399" strokeWidth="2" />
        {fPts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="#34d399" />
        ))}
        {forecast.map((f, i) =>
          i % 3 === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="#475569">
              {f.hour}
            </text>
          ) : null
        )}
      </svg>
    </div>
  );
}
