import { BadgeCheck, Database, Cpu, WifiOff } from 'lucide-react';

export default function DataDisclaimer() {
  return (
    <div className="rounded-2xl border border-yellow-400/20 bg-yellow-500/5 p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-yellow-300">
        <WifiOff className="h-4 w-4" /> About this data — read before use
      </h3>
      <ul className="mt-3 grid gap-2 text-xs leading-relaxed text-slate-400 sm:grid-cols-2">
        <li className="flex gap-2">
          <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" />
          Building names, floor names, QR codes and 3D positions are <strong className="text-slate-300">placeholders</strong>. The supplied LCIT photographs are visual references, not a verified digital survey.
        </li>
        <li className="flex gap-2">
          <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" />
          Crowd numbers come from <strong className="text-slate-300">voluntary QR check-ins plus simulated sessions</strong>, not sensors or physical counting.
        </li>
        <li className="flex gap-2">
          <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" />
          A QR check-in does <strong className="text-slate-300">not</strong> measure every person physically present on a floor — only students who scanned.
        </li>
        <li className="flex gap-2">
          <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" />
          Historical charts and AI forecasts use <strong className="text-slate-300">simulated sample data</strong> based on a typical campus rhythm. They are not real measurements or predictions.
        </li>
      </ul>
    </div>
  );
}
