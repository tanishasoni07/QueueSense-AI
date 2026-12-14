import type { CheckIn, CampusStats, CrowdLevel, ForecastPoint, HourlyPoint } from './types';
import { CHECKIN_TTL_MS, crowdLevelFor, CROWD_THRESHOLDS } from './types';
import { CAMPUS_BUILDINGS, ALL_FLOORS } from './campusData';

const STORAGE_KEY = 'queuesense-checkins-v1';
const SESSION_KEY = 'queuesense-session-id';

function getSessionKey(): string {
  let key = localStorage.getItem(SESSION_KEY);
  if (!key) {
    key = `sess-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, key);
  }
  return key;
}

export function loadCheckIns(): CheckIn[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const now = Date.now();
    return (JSON.parse(raw) as CheckIn[]).filter((c) => c.expiresAt > now);
  } catch {
    return [];
  }
}

function persist(checkIns: CheckIn[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(checkIns));
}

export function computeStats(checkIns: CheckIn[]): CampusStats {
  const now = Date.now();
  const active = checkIns.filter((c) => c.expiresAt > now);

  const byBuilding = CAMPUS_BUILDINGS.map((b) => {
    const count = active.filter((c) => c.buildingId === b.id).length;
    return { buildingId: b.id, activeCheckIns: count, level: crowdLevelFor(count) };
  });

  const floors = ALL_FLOORS.map((f) => {
    const count = active.filter((c) => c.floorId === f.id).length;
    return { floorId: f.id, buildingId: f.buildingId, activeCheckIns: count, level: crowdLevelFor(count) };
  });

  return {
    totalBuildings: CAMPUS_BUILDINGS.length,
    totalFloors: ALL_FLOORS.length,
    activeCheckIns: active.length,
    checkedInBuildings: byBuilding.filter((b) => b.activeCheckIns > 0).length,
    byBuilding,
    floors,
  };
}

export function checkedInFloors(checkIns: CheckIn[]): Set<string> {
  const now = Date.now();
  const sessionKey = getSessionKey();
  return new Set(
    checkIns
      .filter((c) => c.expiresAt > now && c.sessionKey === sessionKey)
      .map((c) => c.floorId)
  );
}

export function checkIn(checkIns: CheckIn[], floorId: string, buildingId: string): { next: CheckIn[]; error?: string } {
  const now = Date.now();
  const active = checkIns.filter((c) => c.expiresAt > now);

  // duplicate prevention: one active check-in per floor per session
  if (active.some((c) => c.floorId === floorId && c.sessionKey === getSessionKey())) {
    return { next: checkIns, error: 'You are already checked in to this floor.' };
  }
  // one active location per session: switching floors checks out of the previous one
  const others = active.filter((c) => c.sessionKey !== getSessionKey());
  const mine = active
    .filter((c) => c.sessionKey === getSessionKey())
    .map((c) => ({ ...c, expiresAt: now })); // check-out previous location

  const entry: CheckIn = {
    id: `ci-${now}-${Math.random().toString(36).slice(2, 7)}`,
    floorId,
    buildingId,
    checkedInAt: now,
    expiresAt: now + CHECKIN_TTL_MS,
    sessionKey: getSessionKey(),
  };
  const next = [...others, ...mine, entry];
  persist(next);
  return { next };
}

export function checkOut(checkIns: CheckIn[], floorId: string): CheckIn[] {
  const now = Date.now();
  const next = checkIns.map((c) =>
    c.floorId === floorId && c.sessionKey === getSessionKey() && c.expiresAt > now
      ? { ...c, expiresAt: now }
      : c
  );
  persist(next);
  return next;
}

export function forceExpire(checkIns: CheckIn[]): CheckIn[] {
  const now = Date.now();
  const active = checkIns.filter((c) => c.expiresAt > now);
  if (active.length !== checkIns.length) persist(active);
  return active;
}

/**
 * SIMULATED HISTORICAL DATA
 * Generated from a realistic campus rhythm curve (morning arrival peak,
 * lunch spike, evening decline). This is sample data, not real measurements.
 */
function dayCurve(hour: number): number {
  // 7:00 low -> 10:00 peak -> 12:30 lunch bump -> 16:00 moderate -> 19:00 empty
  const gauss = (x: number, mu: number, sigma: number) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma));
  return (
    22 * gauss(hour, 10.2, 1.6) +
    14 * gauss(hour, 12.8, 0.9) +
    10 * gauss(hour, 15.5, 1.8) +
    2 * gauss(hour, 7.5, 1.0)
  );
}

export function generateHourlyHistory(): HourlyPoint[] {
  const out: HourlyPoint[] = [];
  for (let h = 7; h <= 19; h++) {
    const base = dayCurve(h);
    const noise = 0.85 + Math.random() * 0.3;
    out.push({
      hour: `${String(h).padStart(2, '0')}:00`,
      checkIns: Math.round(base * noise),
      activeEstimate: Math.round(base * noise * 1.4),
    });
  }
  return out;
}

export function generateWeeklyHistory(): { day: string; checkIns: number }[] {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days.map((d, i) => ({
    day: d,
    checkIns: Math.round(140 + Math.sin((i / 5) * Math.PI) * 60 + Math.random() * 30 - (i === 5 ? 70 : 0)),
  }));
}

/**
 * SIMULATED AI FORECAST
 * A weighted moving average over the historical curve plus weekend/decay
 * adjustments, with confidence bands. Placeholder logic, not a real model.
 */
export function generateForecast(history: HourlyPoint[]): ForecastPoint[] {
  const values = history.map((h) => h.checkIns);
  return history.map((h, i) => {
    const window = values.slice(Math.max(0, i - 3), i + 1);
    const weights = window.map((_, j) => 1 + j * 0.5);
    const wSum = weights.reduce((a, b) => a + b, 0);
    const wma = window.reduce((acc, v, j) => acc + v * weights[j], 0) / wSum;
    const momentum = i > 0 ? wma - values[i - 1] : 0;
    const forecast = Math.max(0, Math.round(wma + momentum * 0.6));
    const spread = 3 + i * 0.8;
    return {
      hour: h.hour,
      forecast,
      lower: Math.max(0, Math.round(forecast - spread)),
      upper: Math.round(forecast + spread),
    };
  });
}

export function levelForCount(count: number): CrowdLevel {
  return crowdLevelFor(count);
}

export { CROWD_THRESHOLDS };
