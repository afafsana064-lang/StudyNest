import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, Card, Seg, Fab, Sheet, Field, Chip, Btn, Empty } from '../components/UI';
import { useData } from '../store';
import { C } from '../theme';
import { isoDay, parseISO, fmtDate, dueLabel, daysFromToday, pickDate, subjectColor } from '../utils';
import { scheduleAt, cancelNotif, setupNotifications } from '../notifications';

const PR = { high: { c: C.danger, bg: C.dangerSoft, l: 'High' }, medium: { c: C.accent, bg: C.accentSoft, l: 'Medium' }, low: { c: C.success, bg: C.successSoft, l: 'Low' } };

export default function TasksScreen() {
  const { data, add, patch, remove } = useData();
  const [kind, setKind] = useState('task');
  const [filter, setFilter] = useState('pending');
  const [form, setForm] = useState(null);

  const items = data.tasks
    .filter((t) => t.kind === kind && (filter === 'all' || (filter === 'done') === !!t.done))
    .sort((a, b) => (a.done === b.done ? (a.due || '9999').localeCompare(b.due || '9999') : a.done ? 1 : -1));

  const open = (t) => setForm(t ? { ...t } : { kind, title: '', subject: '', priority: 'medium', due: isoDay(new Date(Date.now() + 86400000)), remind: true });

  const save = async () => {
    if (!form.title.trim()) return Alert.alert('Title needed', 'Please give it a title.');
    let notifId = form.notifId || null;
    await cancelNotif(notifId); notifId = null;
    if (form.remind && form.due && !form.done) {
      await setupNotifications();
      const d = parseISO(form.due); d.setHours(8, 0, 0, 0);
      const when = d.getTime() > Date.now() ? d : new Date(Date.now() + 60000 * 2);
      notifId = daysFromToday(form.due) >= 0 ? await scheduleAt(when, `${form.kind === 'assignment' ? 'Assignment' : 'Task'} due today`, form.title.trim()) : null;
    }
    const item = { kind: form.kind, title: form.title.trim(), subject: (form.subject || '').trim(), priority: form.priority, due: form.due, remind: form.remind, notifId, done: !!form.done, doneAt: form.doneAt || null };
    if (form.id) patch('tasks', form.id, item); else add('tasks', item);
    setForm(null);
  };
  const del = () => Alert.alert('Delete?', form.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { await cancelNotif(form.notifId); remove('tasks', form.id); setForm(null); } }]);
  const toggle = async (t) => { if (!t.done) await cancelNotif(t.notifId); patch('tasks', t.id, { done: !t.done, doneAt: !t.done ? Date.now() : null }); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Tasks" subtitle={`${data.tasks.filter((t) => !t.done).length} pending in total`} />
      <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
        <Seg options={[{ label: 'Daily Tasks', value: 'task' }, { label: 'Assignments', value: 'assignment' }]} value={kind} onChange={setKind} />
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <Chip label="Pending" active={filter === 'pending'} onPress={() => setFilter('pending')} />
          <Chip label="Completed" active={filter === 'done'} onPress={() => setFilter('done')} />
          <Chip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
        </View>
      </View>
      <FlatList data={items} keyExtractor={(t) => t.id} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 110 }}
        ListEmptyComponent={<Card><Empty icon={kind === 'task' ? 'checkmark-done-outline' : 'document-text-outline'} text={filter === 'done' ? 'Nothing completed yet.' : `No ${kind === 'task' ? 'tasks' : 'assignments'} here. Tap + to add one.`} /></Card>}
        renderItem={({ item: t }) => {
          const p = PR[t.priority] || PR.medium;
          const late = t.due && !t.done && daysFromToday(t.due) < 0;
          return (
            <Card onPress={() => open(t)} style={{ flexDirection: 'row', alignItems: 'center', opacity: t.done ? 0.6 : 1 }}>
              <TouchableOpacity onPress={() => toggle(t)} hitSlop={10}>
                <Ionicons name={t.done ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={t.done ? C.success : p.c} />
              </TouchableOpacity>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '700', fontSize: 15, color: C.text, textDecorationLine: t.done ? 'line-through' : 'none' }}>{t.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                  {t.subject ? <Text style={{ color: subjectColor(t.subject), fontWeight: '700', fontSize: 12, marginRight: 8 }}>{t.subject}</Text> : null}
                  {t.due ? <Text style={{ color: late ? C.danger : C.muted, fontSize: 12 }}>{dueLabel(t.due)}</Text> : null}
                </View>
              </View>
              <View style={{ backgroundColor: p.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}><Text style={{ color: p.c, fontWeight: '800', fontSize: 11 }}>{p.l}</Text></View>
            </Card>
          );
        }} />
      <Fab onPress={() => open(null)} />

      <Sheet visible={!!form} onClose={() => setForm(null)} title={form ? `${form.id ? 'Edit' : 'New'} ${form.kind === 'assignment' ? 'assignment' : 'task'}` : ''}>
        {form ? (
          <>
            <Field label="Title" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder={form.kind === 'assignment' ? 'e.g. Physics lab report' : 'e.g. Revise Chapter 3'} />
            <Field label="Subject (optional)" value={form.subject} onChangeText={(v) => setForm({ ...form, subject: v })} placeholder="e.g. Physics" />
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 6 }}>Priority</Text>
            <View style={{ flexDirection: 'row' }}>
              {Object.keys(PR).map((k) => <Chip key={k} label={PR[k].l} active={form.priority === k} color={PR[k].c} onPress={() => setForm({ ...form, priority: k })} />)}
            </View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginVertical: 6 }}>{form.kind === 'assignment' ? 'Submission date' : 'Deadline'}</Text>
            <Btn kind="soft" icon="calendar-outline" title={form.due ? fmtDate(form.due) + ` (${dueLabel(form.due)})` : 'Pick a date'} onPress={() => pickDate(form.due ? parseISO(form.due) : new Date(), (d) => setForm({ ...form, due: isoDay(d) }))} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 16 }}>
              <Text style={{ fontWeight: '700', color: C.text }}>Remind me at 8:00 AM on the due date</Text>
              <Switch value={!!form.remind} onValueChange={(v) => setForm({ ...form, remind: v })} trackColor={{ true: C.primary }} />
            </View>
            <Btn title="Save" onPress={save} />
            {form.id ? <Btn kind="danger" title="Delete" onPress={del} style={{ marginTop: 10 }} /> : null}
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
