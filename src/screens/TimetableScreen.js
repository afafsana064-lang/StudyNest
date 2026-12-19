import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Header, Card, Seg, Fab, Sheet, Field, Chip, Btn, Empty } from '../components/UI';
import { useData } from '../store';
import { C } from '../theme';
import { DAYS, DAYS_FULL, dayIndex, fmtTime, toMinutes, subjectColor, pickTime, timeToDate, timeStr } from '../utils';
import { scheduleWeekly, cancelNotif, setupNotifications } from '../notifications';

export default function TimetableScreen() {
  const { data, add, patch, remove } = useData();
  const [view, setView] = useState('day');
  const [sel, setSel] = useState(dayIndex());
  const [form, setForm] = useState(null);

  const open = (c) => setForm(c ? { ...c } : { subject: '', day: sel, start: '09:00', end: '10:00', room: '' });
  const list = (d) => data.classes.filter((c) => c.day === d).sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

  const save = async () => {
    if (!form.subject.trim()) return Alert.alert('Subject needed', 'Please enter the subject name.');
    if (toMinutes(form.end) <= toMinutes(form.start)) return Alert.alert('Check timings', 'End time must be after the start time.');
    await setupNotifications();
    if (form.notifId) await cancelNotif(form.notifId);
    const notifId = await scheduleWeekly(form.day, form.start, `Class soon: ${form.subject.trim()}`, `Starts at ${fmtTime(form.start)}${form.room ? ' · ' + form.room : ''}`);
    const item = { subject: form.subject.trim(), day: form.day, start: form.start, end: form.end, room: form.room.trim(), notifId };
    if (form.id) patch('classes', form.id, item); else add('classes', item);
    setForm(null);
  };
  const del = () => {
    Alert.alert('Delete class?', form.subject, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { await cancelNotif(form.notifId); remove('classes', form.id); setForm(null); } }]);
  };

  const ClassCard = ({ c, showDay }) => (
    <Card onPress={() => open(c)} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 5, height: 46, borderRadius: 3, backgroundColor: subjectColor(c.subject), marginRight: 12 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>{c.subject}</Text>
        <Text style={{ color: C.muted, marginTop: 2 }}>{showDay ? DAYS[c.day] + ' · ' : ''}{fmtTime(c.start)} – {fmtTime(c.end)}{c.room ? ` · ${c.room}` : ''}</Text>
      </View>
    </Card>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Timetable" subtitle="Your weekly classes" />
      <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
        <Seg options={[{ label: 'Daily', value: 'day' }, { label: 'Weekly', value: 'week' }]} value={view} onChange={setView} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 110 }}>
        {view === 'day' ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
              {DAYS.map((d, i) => (
                <TouchableOpacity key={d} onPress={() => setSel(i)} style={{ width: 44, paddingVertical: 10, borderRadius: 14, alignItems: 'center', backgroundColor: sel === i ? C.primary : C.card }}>
                  <Text style={{ fontWeight: '700', fontSize: 12, color: sel === i ? '#fff' : C.muted }}>{d}</Text>
                  <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 5, backgroundColor: list(i).length ? (sel === i ? '#fff' : C.primary) : 'transparent' }} />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, marginBottom: 10 }}>{DAYS_FULL[sel]}</Text>
            {list(sel).length ? list(sel).map((c) => <ClassCard key={c.id} c={c} />) : <Card><Empty icon="cafe-outline" text="No classes on this day. Tap + to add one." /></Card>}
          </>
        ) : (
          DAYS_FULL.map((name, i) => (
            <View key={name}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: i === dayIndex() ? C.primary : C.text, marginTop: 8, marginBottom: 8 }}>{name}{i === dayIndex() ? '  · Today' : ''}</Text>
              {list(i).length ? list(i).map((c) => <ClassCard key={c.id} c={c} />) : <Text style={{ color: C.muted, marginBottom: 8, marginLeft: 4 }}>Free day</Text>}
            </View>
          ))
        )}
      </ScrollView>
      <Fab onPress={() => open(null)} />

      <Sheet visible={!!form} onClose={() => setForm(null)} title={form && form.id ? 'Edit class' : 'Add class'}>
        {form ? (
          <>
            <Field label="Subject" value={form.subject} onChangeText={(v) => setForm({ ...form, subject: v })} placeholder="e.g. Engineering Mathematics" />
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 6 }}>Day</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {DAYS.map((d, i) => <Chip key={d} label={d} active={form.day === i} onPress={() => setForm({ ...form, day: i })} />)}
            </View>
            <View style={{ flexDirection: 'row', marginTop: 6, marginBottom: 14 }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 6 }}>Starts</Text>
                <Btn kind="soft" title={fmtTime(form.start)} icon="time-outline" onPress={() => pickTime(timeToDate(form.start), (d) => setForm({ ...form, start: timeStr(d) }))} />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 6 }}>Ends</Text>
                <Btn kind="soft" title={fmtTime(form.end)} icon="time-outline" onPress={() => pickTime(timeToDate(form.end), (d) => setForm({ ...form, end: timeStr(d) }))} />
              </View>
            </View>
            <Field label="Room / Teacher (optional)" value={form.room} onChangeText={(v) => setForm({ ...form, room: v })} placeholder="e.g. Room 204" />
            <Btn title="Save class" onPress={save} />
            {form.id ? <Btn kind="danger" title="Delete class" onPress={del} style={{ marginTop: 10 }} /> : null}
            <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 12 }}>You'll get a reminder 10 minutes before this class every week.</Text>
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
