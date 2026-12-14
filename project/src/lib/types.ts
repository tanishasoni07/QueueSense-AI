export type CrowdLevel = 'low' | 'moderate' | 'high';

export interface Floor {
  id: string;
  number: number;
  name: string;
  qrCode: string;
}

export interface Building {
  id: string;
  name: string;
  shortName: string;
  code: string;
  /** position on the 3D grid */
  position: [number, number];
  /** footprint (x, z) in grid units */
  size: [number, number];
  color: string;
  style: 'central' | 'wing' | 'garden';
  photo: string;
  photoCaption: string;
  floors: Floor[];
}

export interface CheckIn {
  id: string;
  floorId: string;
  buildingId: string;
  checkedInAt: number;
  /** ms timestamp when this check-in auto-expires */
  expiresAt: number;
  sessionKey: string;
}

export interface FloorOccupancy {
  floorId: string;
  buildingId: string;
  activeCheckIns: number;
  level: CrowdLevel;
}

export interface CampusStats {
  totalBuildings: number;
  totalFloors: number;
  activeCheckIns: number;
  checkedInBuildings: number;
  byBuilding: { buildingId: string; activeCheckIns: number; level: CrowdLevel }[];
  floors: FloorOccupancy[];
}

export interface HourlyPoint {
  hour: string;
  checkIns: number;
  /** simulated historical occupancy derived from check-in curve */
  activeEstimate: number;
}

export interface ForecastPoint {
  hour: string;
  forecast: number;
  lower: number;
  upper: number;
}

export interface ScanResult {
  ok: boolean;
  message: string;
  floor?: Floor;
  building?: Building;
}

export const CHECKIN_TTL_MS = 45 * 60 * 1000; // 45 minutes until auto check-out

export const CROWD_THRESHOLDS = {
  low: 3, // <= 3 active check-ins = low
  moderate: 8, // <= 8 = moderate, > 8 = high
};

export function crowdLevelFor(activeCheckIns: number): CrowdLevel {
  if (activeCheckIns <= CROWD_THRESHOLDS.low) return 'low';
  if (activeCheckIns <= CROWD_THRESHOLDS.moderate) return 'moderate';
  return 'high';
}

export const CROWD_COLORS: Record<CrowdLevel, { hex: string; tailwind: string; label: string }> = {
  low: { hex: '#10b981', tailwind: 'text-emerald-400', label: 'Low activity' },
  moderate: { hex: '#eab308', tailwind: 'text-yellow-400', label: 'Moderate activity' },
  high: { hex: '#ef4444', tailwind: 'text-red-400', label: 'High activity' },
};
