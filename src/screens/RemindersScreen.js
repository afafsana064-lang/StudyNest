import React, { useState } from 'react';
import { View, Text, FlatList, Alert, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, Card, Fab, Sheet, Field, Btn, Empty } from '../components/UI';
import { useData } from '../store';
import { C } from '../theme';
import { pickDate, pickTime, fmtDate, isoDay, parseISO, timeStr, fmtTime, timeToDate } from '../utils';
import { scheduleAt, cancelNotif, setupNotifications } from '../notifications';

export default function RemindersScreen({ navigation }) {
  const { data, add, remove } = useData();
  const [form, setForm] = useState(null);
  const open = () => setForm({ title: '', date: isoDay(), time: timeStr(new Date(Date.now() + 3600000)) });
  const items = [...data.reminders].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const save = async () => {
    if (!form.title.trim()) return Alert.alert('Title needed', 'What should we remind you about?');
    const when = parseISO(form.date); const [h, m] = form.time.split(':').map(Number); when.setHours(h, m, 0, 0);
    if (when.getTime() <= Date.now()) return Alert.alert('Pick a future time', 'That time has already passed.');
    const ok = await setupNotifications();
    if (!ok) Alert.alert('Notifications are off', 'Allow notifications for StudyNest in your phone settings to receive reminders.');
    const notifId = await scheduleAt(when, 'StudyNest reminder', form.title.trim());
    add('reminders', { title: form.title.trim(), date: form.date, time: form.time, notifId });
    setForm(null);
  };
  const del = (r) => Alert.alert('Delete reminder?', r.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { await cancelNotif(r.notifId); remove('reminders', r.id); } }]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Reminders" subtitle="Study sessions, exams and more" onBack={() => navigation.goBack()} />
      <FlatList data={items} keyExtractor={(r) => r.id} contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 110 }}
        ListHeaderComponent={<Text style={{ color: C.muted, marginBottom: 12 }}>Class and deadline reminders are created automatically. Add your own study-session reminders here.</Text>}
        ListEmptyComponent={<Card><Empty icon="notifications-outline" text="No reminders yet. Tap + to add one." /></Card>}
        renderItem={({ item: r }) => {
          const past = parseISO(r.date).setHours(...r.time.split(':').map(Number), 0, 0) < Date.now();
          return (
            <Card style={{ flexDirection: 'row', alignItems: 'center', opacity: past ? 0.55 : 1 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="alarm" size={22} color={C.accent} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '700', color: C.text }}>{r.title}</Text>
                <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{fmtDate(r.date)} · {fmtTime(r.time)}{past ? ' · done' : ''}</Text>
              </View>
              <TouchableOpacity onPress={() => del(r)}><Ionicons name="trash-outline" size={22} color={C.danger} /></TouchableOpacity>
            </Card>
          );
        }} />
      <Fab onPress={open} />
      <Sheet visible={!!form} onClose={() => setForm(null)} title="New reminder">
        {form ? (
          <>
            <Field label="Remind me to…" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="e.g. Study Chemistry for 1 hour" />
            <View style={{ flexDirection: 'row', marginBottom: 16 }}>
              <Btn kind="soft" icon="calendar-outline" title={fmtDate(form.date)} style={{ flex: 1, marginRight: 8 }} onPress={() => pickDate(parseISO(form.date), (d) => setForm({ ...form, date: isoDay(d) }))} />
              <Btn kind="soft" icon="time-outline" title={fmtTime(form.time)} style={{ flex: 1, marginLeft: 8 }} onPress={() => pickTime(timeToDate(form.time), (d) => setForm({ ...form, time: timeStr(d) }))} />
            </View>
            <Btn title="Set reminder" icon="alarm-outline" onPress={save} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
