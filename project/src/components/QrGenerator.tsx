import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download, Copy, Check, Printer, Building2, Layers, Sparkles } from 'lucide-react';
import { CAMPUS_BUILDINGS } from '@/lib/campusData';
import { useCrowd } from '@/lib/useCrowd';

export default function QrGenerator() {
  const { doCheckIn } = useCrowd();
  const [selectedBuildingId, setSelectedBuildingId] = useState(CAMPUS_BUILDINGS[0].id);
  const selectedBuilding =
    CAMPUS_BUILDINGS.find((b) => b.id === selectedBuildingId) ?? CAMPUS_BUILDINGS[0];

  const [selectedFloorId, setSelectedFloorId] = useState(selectedBuilding.floors[0].id);
  const selectedFloor =
    selectedBuilding.floors.find((f) => f.id === selectedFloorId) ?? selectedBuilding.floors[0];

  const [customCode, setCustomCode] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [checkInMsg, setCheckInMsg] = useState<string | null>(null);

  const activeCode = useCustom && customCode.trim() ? customCode.trim() : selectedFloor.qrCode;

  useEffect(() => {
    setSelectedFloorId(selectedBuilding.floors[0].id);
  }, [selectedBuilding]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(activeCode, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [activeCode]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${activeCode}.png`;
    a.click();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  const handlePrint = () => {
    if (!qrDataUrl) return;
    const win = window.open('', '_blank', 'width=480,height=620');
    if (!win) return;
    const title = useCustom ? 'Custom QR Code' : `${selectedBuilding.name} — ${selectedFloor.name}`;
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${activeCode} · QueueSense AI</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
            .card { border: 2px solid #cbd5e1; border-radius: 16px; padding: 32px; text-align: center; background: #fff; max-width: 340px; }
            .brand { font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #0284c7; margin-bottom: 8px; }
            h1 { font-size: 18px; margin: 0 0 6px; }
            p { font-size: 13px; color: #475569; margin: 0 0 20px; }
            img { width: 240px; height: 240px; border-radius: 8px; border: 1px solid #e2e8f0; }
            .code { margin-top: 16px; font-family: monospace; font-size: 15px; font-weight: 700; background: #f1f5f9; padding: 6px 12px; border-radius: 8px; display: inline-block; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="brand">QueueSense AI · Check-In</div>
            <h1>${title}</h1>
            <p>Scan with the QueueSense QR Check-in tab to register your floor presence.</p>
            <img src="${qrDataUrl}" alt="${activeCode}" />
            <div class="code">${activeCode}</div>
          </div>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleTestCheckIn = () => {
    if (useCustom) return;
    const res = doCheckIn(selectedFloor.id, selectedBuilding.id);
    if (res.ok) {
      setCheckInMsg(`Checked in to ${selectedBuilding.shortName} · ${selectedFloor.name}`);
    } else {
      setCheckInMsg(res.error ?? 'Check-in failed.');
    }
    setTimeout(() => setCheckInMsg(null), 3000);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,380px)]">
      {/* Configuration & Floor Directory */}
      <div className="space-y-5 rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10">
            <QrCode className="h-5 w-5 text-cyan-300" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">Campus QR Code Generator</h3>
            <p className="text-xs text-slate-400">
              Generate downloadable and printable QR posters for any building floor or custom payload.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 p-1">
          <button
            type="button"
            onClick={() => setUseCustom(false)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
              !useCustom
                ? 'bg-cyan-500/20 text-cyan-300 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Campus Location
          </button>
          <button
            type="button"
            onClick={() => setUseCustom(true)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
              useCustom
                ? 'bg-cyan-500/20 text-cyan-300 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Custom Payload
          </button>
        </div>

        {!useCustom ? (
          <div className="space-y-4">
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Building2 className="h-3.5 w-3.5 text-cyan-400" />
                Select Building
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {CAMPUS_BUILDINGS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBuildingId(b.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      b.id === selectedBuildingId
                        ? 'border-cyan-400/50 bg-cyan-500/10 text-slate-100'
                        : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    <p className="text-xs font-semibold">{b.shortName}</p>
                    <p className="truncate text-[11px] text-slate-400">{b.name}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Layers className="h-3.5 w-3.5 text-cyan-400" />
                Select Floor
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {selectedBuilding.floors.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFloorId(f.id)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                      f.id === selectedFloor.id
                        ? 'border-emerald-400/50 bg-emerald-500/10 text-slate-100'
                        : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-medium">Floor {f.number}</p>
                      <p className="text-[11px] text-slate-400">{f.name}</p>
                    </div>
                    <span className="font-mono text-[10px] text-cyan-300">{f.qrCode}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-300">
              Custom QR Text or Location Code
            </label>
            <input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="e.g. LCIT-A1-F1 or https://..."
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/50 focus:outline-none"
            />
            <p className="mt-2 text-[11px] text-slate-500">
              Enter any text or campus code to encode into a scannable QR image.
            </p>
          </div>
        )}
      </div>

      {/* Live QR Preview & Actions */}
      <div className="flex flex-col items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 p-6 text-center backdrop-blur-xl">
        <div className="w-full">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
            {useCustom ? 'Custom QR Preview' : `${selectedBuilding.shortName} · Floor ${selectedFloor.number}`}
          </p>
          <h4 className="mt-1 text-sm font-medium text-slate-200">
            {useCustom ? 'Encoded Payload' : selectedFloor.name}
          </h4>
        </div>

        <div className="my-5 rounded-2xl border border-white/15 bg-white p-4 shadow-lg">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code for ${activeCode}`} className="h-52 w-52" />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center text-xs text-slate-500">
              Generating QR…
            </div>
          )}
        </div>

        <div className="w-full space-y-3">
          <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2">
            <span className="font-mono text-xs text-cyan-300">{activeCode}</span>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy code"
              className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-slate-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrDataUrl}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/20 px-3 py-2.5 text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/30 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!qrDataUrl}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-800/70 px-3 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Poster
            </button>
          </div>

          {!useCustom && (
            <button
              type="button"
              onClick={handleTestCheckIn}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Simulate Check-in with this QR
            </button>
          )}

          {checkInMsg && (
            <p className="text-xs text-emerald-300">{checkInMsg}</p>
          )}
        </div>
      </div>
    </div>
  );
}
