import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, ScanLine, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { findFloorByQr } from '@/lib/campusData';
import { CROWD_COLORS } from '@/lib/types';
import { useCrowd } from '@/lib/useCrowd';

const SCANNER_REGION_ID = 'queuesense-qr-region';

export default function QrScanner() {
  const { stats, doCheckIn, doCheckOut, checkedInFloorIds, checkIns } = useCrowd();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'scanning' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'warn'; text: string } | null>(null);
  const [lastFound, setLastFound] = useState<ReturnType<typeof findFloorByQr>>(undefined);
  const lastScanRef = useRef(0);

  const cleanupScanner = async (scanner: Html5Qrcode | null) => {
    if (!scanner) return;
    try {
      await scanner.stop();
    } catch {
      // Ignore if scanner was not running
    }
    try {
      scanner.clear();
    } catch {
      // Ignore if DOM element was already cleared or unmounted
    }
  };

  useEffect(() => {
    return () => {
      const s = scannerRef.current;
      scannerRef.current = null;
      void cleanupScanner(s);
    };
  }, []);

  const handleScan = (raw: string) => {
    const now = Date.now();
    if (now - lastScanRef.current < 2500) return; // debounce duplicate reads
    lastScanRef.current = now;

    if (!raw.trim()) {
      setFeedback({ kind: 'err', text: 'No QR value was detected. Try scanning again or enter a code manually.' });
      return;
    }

    const found = findFloorByQr(raw);
    if (!found) {
      setFeedback({ kind: 'err', text: `Unknown QR code "${raw}". No registered LCIT location matches.` });
      return;
    }
    setLastFound(found);
    const res = doCheckIn(found.floor.id, found.building.id);
    if (res.ok) {
      setFeedback({ kind: 'ok', text: `Checked in: ${found.building.name} — ${found.floor.name}. Your check-in auto-expires in 45 minutes.` });
    } else {
      setFeedback({ kind: 'err', text: res.error ?? 'Check-in failed.' });
    }
  };

  const startCamera = async () => {
    setCameraState('starting');
    setCameraError('');
    try {
      if (scannerRef.current) {
        await cleanupScanner(scannerRef.current);
        scannerRef.current = null;
      }
      const scanner = new Html5Qrcode(SCANNER_REGION_ID, { verbose: false });
      scannerRef.current = scanner;

      const config = { fps: 10, qrbox: { width: 230, height: 230 } };
      let started = false;

      try {
        const cameras = await Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          const backCam = cameras.find((c) => /back|rear|environment/i.test(c.label));
          const cameraId = backCam ? backCam.id : cameras[0].id;
          await scanner.start(cameraId, config, (decoded) => handleScan(decoded), () => undefined);
          started = true;
        }
      } catch {
        // Fall through to facingMode constraints
      }

      if (!started) {
        try {
          await scanner.start(
            { facingMode: 'environment' },
            config,
            (decoded) => handleScan(decoded),
            () => undefined
          );
        } catch {
          await scanner.start(
            { facingMode: 'user' },
            config,
            (decoded) => handleScan(decoded),
            () => undefined
          );
        }
      }

      setCameraState('scanning');
    } catch (err) {
      await cleanupScanner(scannerRef.current);
      scannerRef.current = null;
      setCameraState('error');
      const msg = err instanceof Error ? err.message : '';
      if (/NotFoundError|Requested device not found|no camera/i.test(msg)) {
        setCameraError('No camera device was found. Use manual code entry below.');
      } else if (/NotAllowedError|Permission/i.test(msg)) {
        setCameraError('Camera permission was denied. Allow camera access in your browser, or use manual code entry below.');
      } else {
        setCameraError(
          'Camera could not be started (it may be in use by another app or require HTTPS/localhost). Use manual code entry below.'
        );
      }
    }
  };

  const stopCamera = async () => {
    const s = scannerRef.current;
    scannerRef.current = null;
    await cleanupScanner(s);
    setCameraState('idle');
  };

  const handleManual = () => {
    if (!manualCode.trim()) return;
    handleScan(manualCode);
    setManualCode('');
  };

  const handleCheckOut = () => {
    if (!lastFound) return;
    doCheckOut(lastFound.floor.id);
    setFeedback({ kind: 'ok', text: `Checked out of ${lastFound.building.shortName}, ${lastFound.floor.name}.` });
  };

  const feedbackStyles = {
    ok: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
    warn: 'border-yellow-400/40 bg-yellow-500/10 text-yellow-300',
    err: 'border-red-400/40 bg-red-500/10 text-red-300',
  } as const;

  const myCheckIn = checkIns.find((c) => lastFound && c.floorId === lastFound.floor.id && c.expiresAt > Date.now());

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10">
            <ScanLine className="h-5 w-5 text-cyan-300" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">QR Location Scanner</h3>
            <p className="text-xs text-slate-400">Scan a building/floor QR code to identify your location and check in voluntarily.</p>
          </div>
        </div>

        <div className="relative mx-auto mt-5 aspect-square w-full max-w-[280px] overflow-hidden rounded-xl border border-cyan-400/20 bg-slate-950/80">
          <div id={SCANNER_REGION_ID} className="h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
          {cameraState === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <QrCode className="h-12 w-12 text-slate-600" />
              <p className="text-xs text-slate-500">Camera is off. Start scanning or enter a code manually.</p>
            </div>
          )}
          {cameraState === 'starting' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80">
              <p className="text-xs text-cyan-300">Starting camera…</p>
            </div>
          )}
          {cameraState === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
              <AlertTriangle className="h-8 w-8 text-yellow-400" />
              <p className="text-xs text-slate-400">{cameraError}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-center gap-3">
          {cameraState !== 'scanning' ? (
            <button
              onClick={startCamera}
              disabled={cameraState === 'starting'}
              className="rounded-lg bg-cyan-500/90 px-5 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              Start camera scan
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="rounded-lg border border-white/15 px-5 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5"
            >
              Stop scanning
            </button>
          )}
        </div>

        <div className="mt-4 border-t border-white/5 pt-4">
          <label className="mb-2 block text-xs font-medium text-slate-400">Manual code entry (demo)</label>
          <div className="flex gap-2">
            <input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleManual()}
              placeholder="e.g. LCIT-LIB-F1"
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 font-mono text-sm text-cyan-200 placeholder:text-slate-600 focus:border-cyan-400/50 focus:outline-none"
            />
            <button
              onClick={handleManual}
              className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-300 transition hover:bg-cyan-500/20"
            >
              Locate
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${feedbackStyles[feedback.kind]}`}>
          {feedback.kind === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : feedback.kind === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {lastFound && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-500">Identified location</p>
              <h4 className="mt-1 font-semibold text-slate-100">{lastFound.building.name}</h4>
              <p className="text-sm text-slate-400">
                Floor {lastFound.floor.number} — {lastFound.floor.name}
              </p>
              <p className="mt-1 font-mono text-xs text-cyan-300/80">{lastFound.floor.qrCode}</p>
            </div>
            {(() => {
              const occ = stats.floors.find((f) => f.floorId === lastFound.floor.id);
              const level = occ?.level ?? 'low';
              return (
                <div className="flex flex-col items-end gap-1 text-right">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${CROWD_COLORS[level].tailwind} border-current/30`}>
                    <span className="h-2 w-2 rounded-full bg-current" />
                    {CROWD_COLORS[level].label}
                  </span>
                  <span className="text-xs text-slate-500">{occ?.activeCheckIns ?? 0} active check-ins</span>
                </div>
              );
            })()}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {checkedInFloorIds.has(lastFound.floor.id) ? (
              <button
                onClick={handleCheckOut}
                className="rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20"
              >
                Check out of this floor
              </button>
            ) : (
              <button
                onClick={() => handleScan(lastFound.floor.qrCode)}
                className="rounded-lg bg-emerald-500/90 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
              >
                Check in here
              </button>
            )}
            {myCheckIn && (
              <span className="text-xs text-slate-500">
                Auto check-out at {new Date(myCheckIn.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
