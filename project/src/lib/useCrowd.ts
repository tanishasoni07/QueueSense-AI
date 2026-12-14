import { useContext } from 'react';
import { CrowdContext } from './CrowdContext';
import type { CrowdContextValue } from './CrowdContext';

export function useCrowd(): CrowdContextValue {
  const ctx = useContext(CrowdContext);
  if (!ctx) throw new Error('useCrowd must be used within CrowdProvider');
  return ctx;
}
