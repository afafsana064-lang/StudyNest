import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SUBJECT_COLORS } from './theme';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAYS_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const pad = (n) => String(n).padStart(2, '0');
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const dayIndex = (d = new Date()) => (d.getDay() + 6) % 7; // Mon = 0
export const fmtDate = (s) => parseISO(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const fmtTime = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`; };
export const timeStr = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const daysFromToday = (s) => Math.round((parseISO(s) - parseISO(isoDay())) / 86400000);
export const lastDays = (n = 7) => {
  const out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(d); }
  return out;
};
export const dueLabel = (s) => {
  const n = daysFromToday(s);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0) return `${-n} days overdue`;
  if (n < 7) return `In ${n} days`;
  return fmtDate(s);
};
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
export const subjectColor = (name = '') => {
  let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return SUBJECT_COLORS[h % SUBJECT_COLORS.length];
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const pickDate = (value, cb) => DateTimePickerAndroid.open({ value, mode: 'date', onChange: (e, d) => { if (e.type === 'set' && d) cb(d); } });
export const pickTime = (value, cb) => DateTimePickerAndroid.open({ value, mode: 'time', is24Hour: false, onChange: (e, d) => { if (e.type === 'set' && d) cb(d); } });
export const timeToDate = (t) => { const [h, m] = t.split(':').map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return d; };
export const noteText = (n) => (n.blocks || []).filter((b) => b.type === 'text').map((b) => b.text).join(' ').replace(/\s+/g, ' ').trim();
