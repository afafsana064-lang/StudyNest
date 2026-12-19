import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Header, Card, Fab, Sheet, Field, Btn, Empty } from '../components/UI';
import { useData } from '../store';
import { C, SUBJECT_COLORS } from '../theme';
import { noteText } from '../utils';

export default function NotebookScreen() {
  const nav = useNavigation();
  const { data, add, patch, update } = useData();
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const query = q.trim().toLowerCase();
  const results = query ? data.notes.filter((n) => (n.title || '').toLowerCase().includes(query) || noteText(n).toLowerCase().includes(query)) : [];

  const save = () => {
    if (!form.name.trim()) return Alert.alert('Name needed', 'Give your notebook a name.');
    const item = { name: form.name.trim(), subject: form.subject.trim(), color: form.color };
    if (form.id) patch('notebooks', form.id, item); else add('notebooks', item);
    setForm(null);
  };
  const del = () => Alert.alert('Delete notebook?', `"${form.name}" and all its notes will be deleted.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { update((d) => ({ ...d, notebooks: d.notebooks.filter((n) => n.id !== form.id), notes: d.notes.filter((n) => n.notebookId !== form.id) })); setForm(null); } }]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Notebook" subtitle="Notes, sketches & handwriting" />
      <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 14, height: 48 }}>
          <Ionicons name="search" size={20} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search all notes…" placeholderTextColor={C.muted} style={{ flex: 1, marginLeft: 10, fontSize: 16, color: C.text }} />
          {q ? <TouchableOpacity onPress={() => setQ('')}><Ionicons name="close-circle" size={20} color={C.muted} /></TouchableOpacity> : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
        {query ? (
          results.length ? results.map((n) => {
            const nb = data.notebooks.find((b) => b.id === n.notebookId);
            return (
              <Card key={n.id} onPress={() => nav.navigate('NoteEditor', { noteId: n.id })}>
                <Text style={{ fontWeight: '800', color: C.text, fontSize: 15 }}>{n.title || 'Untitled'}</Text>
                <Text style={{ color: C.muted, marginTop: 3 }} numberOfLines={2}>{n.kind === 'drawing' ? 'Drawing note' : noteText(n)}</Text>
                <Text style={{ color: nb ? nb.color : C.muted, fontSize: 12, fontWeight: '700', marginTop: 6 }}>{nb ? nb.name : ''}</Text>
              </Card>
            );
          }) : <Card><Empty icon="search-outline" text={`No notes found for "${q}".`} /></Card>
        ) : data.notebooks.length === 0 ? (
          <Card><Empty icon="book-outline" text="No notebooks yet. Tap + to create your first one, for example one per subject." /></Card>
        ) : data.notebooks.map((nb) => {
          const notes = data.notes.filter((n) => n.notebookId === nb.id);
          return (
            <TouchableOpacity key={nb.id} activeOpacity={0.9} onPress={() => nav.navigate('NotebookDetail', { notebookId: nb.id })}
              onLongPress={() => setForm({ ...nb })}
              style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 18, marginBottom: 14, overflow: 'hidden', elevation: 3, shadowColor: '#1E2A5A', shadowOpacity: 0.08, shadowRadius: 12 }}>
              <View style={{ width: 22, backgroundColor: nb.color }}>
                {[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.55)', marginLeft: 6, marginTop: i ? 14 : 14 }} />)}
              </View>
              <View style={{ flex: 1, padding: 16 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: C.text }}>{nb.name}</Text>
                {nb.subject ? <Text style={{ color: nb.color, fontWeight: '700', marginTop: 2 }}>{nb.subject}</Text> : null}
                <Text style={{ color: C.muted, marginTop: 8, fontSize: 13 }}>{notes.filter((n) => n.kind !== 'drawing').length} written · {notes.filter((n) => n.kind === 'drawing').length} drawings</Text>
              </View>
              <TouchableOpacity onPress={() => setForm({ ...nb })} style={{ padding: 16, justifyContent: 'center' }}><Ionicons name="ellipsis-horizontal" size={20} color={C.muted} /></TouchableOpacity>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <Fab onPress={() => setForm({ name: '', subject: '', color: SUBJECT_COLORS[data.notebooks.length % SUBJECT_COLORS.length] })} />
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form && form.id ? 'Edit notebook' : 'New notebook'}>
        {form ? (
          <>
            <Field label="Notebook name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="e.g. Physics Notes" />
            <Field label="Subject" value={form.subject} onChangeText={(v) => setForm({ ...form, subject: v })} placeholder="e.g. Physics" />
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 }}>Cover colour</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
              {SUBJECT_COLORS.map((c) => <TouchableOpacity key={c} onPress={() => setForm({ ...form, color: c })} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c, marginRight: 10, marginBottom: 10, borderWidth: form.color === c ? 4 : 0, borderColor: C.line }} />)}
            </View>
            <Btn title="Save notebook" onPress={save} />
            {form.id ? <Btn kind="danger" title="Delete notebook" onPress={del} style={{ marginTop: 10 }} /> : null}
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
