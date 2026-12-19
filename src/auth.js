import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, cloudEnabled } from './supabase';
import { uid } from './utils';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return String(h); };
const fromSession = (s) => s && s.user ? { id: s.user.id, email: s.user.email, name: (s.user.user_metadata && s.user.user_metadata.name) || '' } : null;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let sub;
    (async () => {
      try {
        if (cloudEnabled) {
          const { data } = await supabase.auth.getSession();
          setUser(fromSession(data.session));
          sub = supabase.auth.onAuthStateChange((_e, session) => setUser(fromSession(session)));
        } else {
          const email = await AsyncStorage.getItem('studynest:session');
          const users = JSON.parse((await AsyncStorage.getItem('studynest:users')) || '{}');
          if (email && users[email]) setUser({ id: users[email].id, email, name: users[email].name });
        }
      } catch (e) {}
      setLoading(false);
    })();
    return () => { if (sub && sub.data) sub.data.subscription.unsubscribe(); };
  }, []);

  const signUp = useCallback(async (name, email, password) => {
    email = email.trim().toLowerCase();
    if (!name.trim()) return 'Please enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(email)) return 'Please enter a valid email address.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    if (cloudEnabled) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() } } });
      if (error) return error.message;
      if (!data.session) return 'Account created! Please confirm your email, then sign in.';
      return null;
    }
    const users = JSON.parse((await AsyncStorage.getItem('studynest:users')) || '{}');
    if (users[email]) return 'An account with this email already exists.';
    users[email] = { id: uid(), name: name.trim(), pw: hash(password) };
    await AsyncStorage.setItem('studynest:users', JSON.stringify(users));
    await AsyncStorage.setItem('studynest:session', email);
    setUser({ id: users[email].id, email, name: name.trim() });
    return null;
  }, []);

  const signIn = useCallback(async (email, password) => {
    email = email.trim().toLowerCase();
    if (!email || !password) return 'Enter your email and password.';
    if (cloudEnabled) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? error.message : null;
    }
    const users = JSON.parse((await AsyncStorage.getItem('studynest:users')) || '{}');
    if (!users[email] || users[email].pw !== hash(password)) return 'Wrong email or password.';
    await AsyncStorage.setItem('studynest:session', email);
    setUser({ id: users[email].id, email, name: users[email].name });
    return null;
  }, []);

  const signOut = useCallback(async () => {
    if (cloudEnabled) await supabase.auth.signOut();
    else { await AsyncStorage.removeItem('studynest:session'); setUser(null); }
  }, []);

  return <Ctx.Provider value={{ user, loading, signUp, signIn, signOut, cloudEnabled }}>{children}</Ctx.Provider>;
}
