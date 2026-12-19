import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, cloudEnabled } from './supabase';
import { uid } from './utils';

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);

const emptyData = (name) => ({
  profile: { name: name || '', course: '', year: '', weeklyGoal: 600 },
  classes: [], tasks: [], reminders: [], notebooks: [], notes: [], sessions: [], updatedAt: 0,
});

export function DataProvider({ user, children }) {
  const [data, setData] = useState(null);
  const [sync, setSync] = useState(cloudEnabled ? 'syncing' : 'local');
  const key = `studynest:data:${user.id}`;
  const ready = useRef(false);
  const latest = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      let local = null;
      try { local = JSON.parse(await AsyncStorage.getItem(key)); } catch (e) {}
      let chosen = local || emptyData(user.name);
      if (cloudEnabled) {
        try {
          const { data: row, error } = await supabase.from('studynest_data').select('data').eq('user_id', user.id).maybeSingle();
          if (error) throw error;
          if (row && row.data && (row.data.updatedAt || 0) > (chosen.updatedAt || 0)) chosen = row.data;
          setSync('synced');
        } catch (e) { setSync('error'); }
      }
      chosen = { ...emptyData(user.name), ...chosen, profile: { ...emptyData(user.name).profile, ...(chosen.profile || {}) } };
      if (!chosen.profile.name) chosen.profile.name = user.name || '';
      if (alive) { latest.current = chosen; setData(chosen); ready.current = true; }
    })();
    return () => { alive = false; };
  }, [key]);

  const localTimer = useRef(null);
  const cloudTimer = useRef(null);
  useEffect(() => {
    if (!data || !ready.current) return;
    latest.current = data;
    clearTimeout(localTimer.current);
    localTimer.current = setTimeout(() => { AsyncStorage.setItem(key, JSON.stringify(data)).catch(() => {}); }, 400);
    if (cloudEnabled) {
      clearTimeout(cloudTimer.current);
      setSync('syncing');
      cloudTimer.current = setTimeout(async () => {
        try {
          const { error } = await supabase.from('studynest_data').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
          setSync(error ? 'error' : 'synced');
        } catch (e) { setSync('error'); }
      }, 2000);
    }
  }, [data]);

  const update = useCallback((fn) => setData((prev) => ({ ...fn(prev), updatedAt: Date.now() })), []);
  const add = useCallback((coll, item) => update((d) => ({ ...d, [coll]: [...d[coll], { id: uid(), ...item }] })), [update]);
  const patch = useCallback((coll, id, p) => update((d) => ({ ...d, [coll]: d[coll].map((x) => (x.id === id ? { ...x, ...p } : x)) })), [update]);
  const remove = useCallback((coll, id) => update((d) => ({ ...d, [coll]: d[coll].filter((x) => x.id !== id) })), [update]);

  if (!data) return null;
  return <Ctx.Provider value={{ data, update, add, patch, remove, sync, user }}>{children}</Ctx.Provider>;
}
