import React, { useState } from 'react';
import { View, Text, FlatList, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, Card, Seg, Fab, Empty } from '../components/UI';
import { DrawingPreview } from '../components/Drawing';
import { useData } from '../store';
import { C } from '../theme';
import { uid, noteText } from '../utils';

export default function NotebookDetailScreen({ route, navigation }) {
  const { notebookId } = route.params;
  const { data, add, remove } = useData();
  const nb = data.notebooks.find((n) => n.id === notebookId);
  const [tab, setTab] = useState('written');
  const [q, setQ] = useState('');
  if (!nb) return null;
  const query = q.trim().toLowerCase();
  const notes = data.notes
    .filter((n) => n.notebookId === notebookId && (tab === 'drawing') === (n.kind === 'drawing'))
    .filter((n) => !query || (n.title || '').toLowerCase().includes(query) || noteText(n).toLowerCase().includes(query))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const create = () => {
    const id = uid();
    const blocks = tab === 'drawing' ? [{ id: uid(), type: 'draw', strokes: [], paper: 'ruled' }] : [{ id: uid(), type: 'text', text: '', style: 'p' }];
    add('notes', { id, notebookId, kind: tab === 'drawing' ? 'drawing' : 'written', title: '', blocks, createdAt: Date.now(), updatedAt: Date.now() });
    navigation.navigate('NoteEditor', { noteId: id });
  };
  const del = (n) => Alert.alert('Delete note?', n.title || 'Untitled', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove('notes', n.id) }]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={nb.name} subtitle={nb.subject || 'Notebook'} onBack={() => navigation.goBack()} />
      <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
        <Seg options={[{ label: 'Written Notes', value: 'written' }, { label: 'Drawing Notes', value: 'drawing' }]} value={tab} onChange={setTab} />
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 14, height: 44, marginTop: 12 }}>
          <Ionicons name="search" size={18} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search in this notebook…" placeholderTextColor={C.muted} style={{ flex: 1, marginLeft: 10, fontSize: 15, color: C.text }} />
        </View>
      </View>
      <FlatList data={notes} keyExtractor={(n) => n.id} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 110 }} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Card><Empty icon={tab === 'drawing' ? 'brush-outline' : 'document-text-outline'} text={query ? 'No matching notes.' : tab === 'drawing' ? 'No drawings yet. Tap + to start sketching.' : 'No notes yet. Tap + to write one.'} /></Card>}
        renderItem={({ item: n }) => {
          const draw = (n.blocks || []).find((b) => b.type === 'draw' && b.w);
          return (
            <Card onPress={() => navigation.navigate('NoteEditor', { noteId: n.id })} onLongPress={() => del(n)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: C.text }} numberOfLines={1}>{n.title || 'Untitled'}</Text>
                <Ionicons name="trash-outline" size={20} color={C.muted} onPress={() => del(n)} />
              </View>
              {tab === 'written' ? <Text style={{ color: C.muted, marginTop: 6 }} numberOfLines={2}>{noteText(n) || 'Empty note'}</Text> : null}
              {draw ? <View style={{ marginTop: 10, maxHeight: 150, overflow: 'hidden', borderRadius: 12 }}><DrawingPreview value={draw} /></View> : null}
              <Text style={{ color: C.muted, fontSize: 11, marginTop: 8 }}>{new Date(n.updatedAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
            </Card>
          );
        }} />
      <Fab onPress={create} icon={tab === 'drawing' ? 'brush' : 'create'} />
    </View>
  );
}
