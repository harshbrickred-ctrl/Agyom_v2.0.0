import { useEffect, useSyncExternalStore } from 'react';
import { ENDPOINTS } from '../config/api';
import { get } from '../services/apiClient';

// Shared, admin-managed cost center list (active ones only). One fetch is shared
// by every screen; call refreshCostCenters() after the admin changes the list.

let state = { items: [], loaded: false, loading: false };
const listeners = new Set();
let inflight = null;

// code -> display name for every cost center seen so far, including inactive
// ones that API records still reference but the active list no longer returns.
const nameCache = new Map();

/** Remember names shipped with API rows ({ costCenter, costCenterName }). */
export function rememberCostCenterNames(rows) {
  (Array.isArray(rows) ? rows : []).forEach((r) => {
    if (r?.costCenter && r?.costCenterName) {
      nameCache.set(String(r.costCenter).toUpperCase(), r.costCenterName);
    }
  });
}

/** Display name for a cost center code; '—' when empty. */
export function costCenterLabel(code, name) {
  if (name) return name;
  if (!code) return '—';
  const key = String(code).toUpperCase();
  return nameCache.get(key) || key;
}

function setState(next) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function refreshCostCenters() {
  if (inflight) return inflight;
  setState({ loading: true });
  inflight = get(ENDPOINTS.COST_CENTERS)
    .then((res) => {
      const list = Array.isArray(res) ? res : res?.data || [];
      list.forEach((c) => nameCache.set(String(c.code).toUpperCase(), c.name));
      setState({ items: list, loaded: true, loading: false });
    })
    .catch(() => setState({ loaded: true, loading: false }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Forget the cached list (e.g. on logout) so the next screen refetches. */
export function resetCostCenters() {
  state = { items: [], loaded: false, loading: false };
  listeners.forEach((l) => l());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => state;

export default function useCostCenters() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    if (!state.loaded && !state.loading) refreshCostCenters();
  }, []);

  // <select>/filter options: value is the immutable code, label the display name.
  const options = snapshot.items.map((c) => ({ value: c.code, label: c.name }));

  return {
    costCenters: snapshot.items,
    options,
    // Same as the exported costCenterLabel; using the hook subscribes the
    // component so it re-renders when names change.
    labelFor: costCenterLabel,
    loading: snapshot.loading,
    refresh: refreshCostCenters,
  };
}
