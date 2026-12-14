import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { CampusStats, CheckIn } from './types';
import { checkedInFloors, computeStats, checkIn as engineCheckIn, checkOut as engineCheckOut, loadCheckIns, forceExpire } from './crowdEngine';

interface CrowdContextValue {
  checkIns: CheckIn[];
  stats: CampusStats;
  checkedInFloorIds: Set<string>;
  doCheckIn: (floorId: string, buildingId: string) => { ok: boolean; error?: string };
  doCheckOut: (floorId: string) => void;
  refresh: () => void;
}

export const CrowdContext = createContext<CrowdContextValue | null>(null);

export function CrowdProvider({ children }: { children: ReactNode }) {
  const [checkIns, setCheckIns] = useState<CheckIn[]>(() => loadCheckIns());
  const checkInsRef = useRef(checkIns);

  // periodically drop expired check-ins so counts and colors stay honest
  useEffect(() => {
    const t = setInterval(() => {
      setCheckIns((prev) => {
        const next = forceExpire(prev);
        checkInsRef.current = next;
        return next;
      });
    }, 30_000);
    return () => clearInterval(t);
  }, []);

  const doCheckIn = useCallback((floorId: string, buildingId: string) => {
    const { next, error } = engineCheckIn(checkInsRef.current, floorId, buildingId);
    if (!error) {
      checkInsRef.current = next;
      setCheckIns(next);
    }
    return error ? { ok: false, error } : { ok: true };
  }, []);

  const doCheckOut = useCallback((floorId: string) => {
    const next = engineCheckOut(checkInsRef.current, floorId);
    checkInsRef.current = next;
    setCheckIns(next);
  }, []);

  const refresh = useCallback(() => {
    const next = forceExpire(checkInsRef.current);
    checkInsRef.current = next;
    setCheckIns(next);
  }, []);

  const stats = useMemo(() => computeStats(checkIns), [checkIns]);
  const checkedInFloorIds = useMemo(() => checkedInFloors(checkIns), [checkIns]);

  return (
    <CrowdContext.Provider value={{ checkIns, stats, checkedInFloorIds, doCheckIn, doCheckOut, refresh }}>
      {children}
    </CrowdContext.Provider>
  );
}

export type { CrowdContextValue };
