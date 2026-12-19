import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Modal, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Header, IconBtn } from '../components/UI';
import { DrawingEditor, DrawingPreview } from '../components/Drawing';
import { useData } from '../store';
import { C } from '../theme';
import { uid } from '../utils';

const textStyle = (b) => ({
  fontSize: b.style === 'h1' ? 28 : b.style === 'h2' ? 21 : 16.5,
  fontWeight: b.bold || b.style === 'h1' || b.style === 'h2' ? '800' : '400',
  fontStyle: b.italic ? 'italic' : 'normal',
  textDecorationLine: b.underline ? 'underline' : 'none',
  color: C.text, lineHeight: b.style === 'h1' ? 36 : b.style === 'h2' ? 28 : 25,
});

export default function NoteEditorScreen({ route, navigation }) {
  const { noteId } = route.params;
  const { data, update, remove } = useData();
  const note = data.notes.find((n) => n.id === noteId);
  const [title, setTitle] = useState(note ? note.title : '');
  const [blocks, setBlocks] = useState(note ? note.blocks : []);
  const [focus, setFocus] = useState(null);
  const [saved, setSaved] = useState(true);
  const [sketch, setSketch] = useState(null); // {id, value} being edited in the modal
  const latest = useRef({ title, blocks });
  latest.current = { title, blocks };
  const dirty = useRef(false);
  const timer = useRef(null);

  const flush = useCallback(() => {
    if (!dirty.current) return;
    dirty.current = false;
    const { title: t, blocks: b } = latest.current;
    update((d) => ({ ...d, notes: d.notes.map((n) => (n.id === noteId ? { ...n, title: t, blocks: b, updatedAt: Date.now() } : n)) }));
    setSaved(true);
  }, [noteId, update]);
  const touch = () => { dirty.current = true; setSaved(false); clearTimeout(timer.current); timer.current = setTimeout(flush, 700); };
  useEffect(() => () => { clearTimeout(timer.current); flush(); }, [flush]);

  if (!note) return null;
  const isDrawing = note.kind === 'drawing';
  const setBlock = (id, p) => { setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...p } : b))); touch(); };
  const fmt = (p) => { if (!focus) return Alert.alert('Tap a text paragraph first', 'Then choose bold, italic, underline or a heading.'); const b = blocks.find((x) => x.id === focus); if (b && b.type === 'text') setBlock(focus, p(b)); };
  const addText = () => { const id = uid(); setBlocks((bs) => [...bs, { id, type: 'text', text: '', style: 'p' }]); setFocus(id); touch(); };
  const addSketch = () => { const id = uid(); setBlocks((bs) => [...bs, { id, type: 'draw', strokes: [], paper: 'plain', w: 0, h: 0 }]); touch(); setSketch({ id, value: { strokes: [], paper: 'plain' } }); };
  const delBlock = (id) => { setBlocks((bs) => bs.filter((b) => b.id !== id)); touch(); };
  const delNote = () => Alert.alert('Delete note?', title || 'Untitled', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { dirty.current = false; clearTimeout(timer.current); remove('notes', noteId); navigation.goBack(); } }]);

  const Tb = ({ icon, label, on, active }) => (
    <TouchableOpacity onPress={on} style={{ minWidth: 40, height: 40, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 6, backgroundColor: active ? C.primary : C.card, flexDirection: 'row' }}>
      {icon ? <Ionicons name={icon} size={20} color={active ? '#fff' : C.text} /> : <Text style={{ fontWeight: '800', color: active ? '#fff' : C.text }}>{label}</Text>}
    </TouchableOpacity>
  );
  const fb = blocks.find((b) => b.id === focus);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={isDrawing ? 'Drawing note' : 'Written note'} subtitle={saved ? '✓ Saved' : 'Saving…'} onBack={() => { flush(); navigation.goBack(); }}
        right={<IconBtn name="trash-outline" color={C.danger} onPress={delNote} />} />
      <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
        <TextInput value={title} onChangeText={(v) => { setTitle(v); touch(); }} placeholder="Title" placeholderTextColor={C.muted} style={{ fontSize: 24, fontWeight: '800', color: C.text, paddingVertical: 6 }} />
      </View>

      {isDrawing ? (
        <DrawingEditor value={blocks[0]} onChange={(v) => { setBlocks((bs) => [{ ...bs[0], ...v }]); touch(); }} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={{ paddingHorizontal: 20, paddingVertical: 6 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always">
              <Tb label="B" on={() => fmt((b) => ({ bold: !b.bold }))} active={fb && fb.bold} />
              <Tb label="I" on={() => fmt((b) => ({ italic: !b.italic }))} active={fb && fb.italic} />
              <Tb label="U" on={() => fmt((b) => ({ underline: !b.underline }))} active={fb && fb.underline} />
              <Tb label="H1" on={() => fmt((b) => ({ style: b.style === 'h1' ? 'p' : 'h1' }))} active={fb && fb.style === 'h1'} />
              <Tb label="H2" on={() => fmt((b) => ({ style: b.style === 'h2' ? 'p' : 'h2' }))} active={fb && fb.style === 'h2'} />
              <Tb icon="text" on={addText} />
              <Tb icon="brush" on={addSketch} />
            </ScrollView>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
            <View style={{ backgroundColor: C.paper, borderRadius: 20, padding: 16, minHeight: 400, borderWidth: 1, borderColor: C.line }}>
              {blocks.map((b) => b.type === 'text' ? (
                <View key={b.id} style={{ marginBottom: 6, borderLeftWidth: 3, borderLeftColor: focus === b.id ? C.primary : 'transparent', paddingLeft: 8 }}>
                  <TextInput value={b.text} multiline onFocus={() => setFocus(b.id)} onChangeText={(v) => setBlock(b.id, { text: v })} placeholder={b.style === 'h1' ? 'Heading' : 'Start writing…'} placeholderTextColor="#B8BBD0" style={[textStyle(b), { padding: 0, textAlignVertical: 'top' }]} scrollEnabled={false} />
                  {focus === b.id && blocks.length > 1 ? <Text onPress={() => delBlock(b.id)} style={{ color: C.danger, fontSize: 12, fontWeight: '700', marginTop: 2 }}>Remove paragraph</Text> : null}
                </View>
              ) : (
                <View key={b.id} style={{ marginVertical: 8 }}>
                  <TouchableOpacity activeOpacity={0.85} onPress={() => setSketch({ id: b.id, value: b })}>
                    {b.w ? <DrawingPreview value={b} /> : <View style={{ height: 120, borderRadius: 12, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.primary, fontWeight: '700' }}>Tap to draw</Text></View>}
                  </TouchableOpacity>
                  <Text onPress={() => delBlock(b.id)} style={{ color: C.danger, fontSize: 12, fontWeight: '700', marginTop: 4 }}>Remove sketch</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <SketchModal sketch={sketch} onClose={() => setSketch(null)} onSave={(v) => { setBlock(sketch.id, v); setSketch(null); }} />
    </View>
  );
}

function SketchModal({ sketch, onClose, onSave }) {
  const cur = useRef(null);
  useEffect(() => { cur.current = null; }, [sketch && sketch.id]);
  return (
    <Modal visible={!!sketch} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {sketch ? (
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <Header title="Sketch" onBack={onClose} right={<TouchableOpacity onPress={() => onSave(cur.current || sketch.value)} style={{ backgroundColor: C.primary, borderRadius: 14, paddingHorizontal: 18, height: 40, justifyContent: 'center', marginLeft: 8 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Done</Text></TouchableOpacity>} />
          <DrawingEditor value={sketch.value} onChange={(v) => { cur.current = v; }} />
        </View>
      ) : null}
    </Modal>
  );
}
