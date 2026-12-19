import React, { useRef, useState, useMemo, memo } from 'react';
import { View, Text, TouchableOpacity, PanResponder, ScrollView } from 'react-native';
import Svg, { Path, Line, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { uid } from '../utils';

export const PEN_COLORS = ['#1B1F3B', '#E5484D', '#F5A524', '#2EB67D', '#3B82F6', '#2A5CAA', '#D946A8', '#8B5E3C'];
export const SIZES = [2, 4, 7, 11, 16];

const r1 = (n) => Math.round(n * 10) / 10;
function toPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]}L${pts[0][0] + 0.1} ${pts[0][1]}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += `Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const l = pts[pts.length - 1];
  return d + `L${l[0]} ${l[1]}`;
}

const StrokePath = memo(function StrokePath({ stroke }) {
  const d = useMemo(() => toPath(stroke.pts), [stroke]);
  return <Path d={d} stroke={stroke.color} strokeWidth={stroke.width} strokeOpacity={stroke.opacity} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
});

function Paper({ w, h, paper }) {
  const lines = [];
  if (paper === 'ruled' || paper === 'grid') for (let y = 40; y < h; y += 32) lines.push(<Line key={'h' + y} x1={0} y1={y} x2={w} y2={y} stroke="#CFE0F5" strokeWidth={1} />);
  if (paper === 'grid') for (let x = 32; x < w; x += 32) lines.push(<Line key={'v' + x} x1={x} y1={0} x2={x} y2={h} stroke="#CFE0F5" strokeWidth={1} />);
  if (paper === 'ruled') lines.push(<Line key="m" x1={44} y1={0} x2={44} y2={h} stroke="#F3B7B7" strokeWidth={1.5} />);
  return <>{lines}</>;
}

// Read-only picture of a drawing (used in notes and lists).
export function DrawingPreview({ value, style }) {
  if (!value || !value.w) return null;
  return (
    <View style={[{ width: '100%', aspectRatio: value.w / value.h, backgroundColor: C.paper, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: C.line }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${value.w} ${value.h}`} preserveAspectRatio="xMidYMid meet">
        <Rect x={0} y={0} width={value.w} height={value.h} fill={C.paper} />
        <Paper w={value.w} h={value.h} paper={value.paper} />
        {(value.strokes || []).map((s) => <StrokePath key={s.id} stroke={s} />)}
      </Svg>
    </View>
  );
}

function hit(stroke, p, rad) {
  const r = rad + stroke.width / 2;
  const pts = stroke.pts;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i][0] - p[0], dy = pts[i][1] - p[1];
    if (dx * dx + dy * dy <= r * r) return true;
    if (i > 0) { // check midpoint of the segment too
      const mx = (pts[i][0] + pts[i - 1][0]) / 2 - p[0], my = (pts[i][1] + pts[i - 1][1]) / 2 - p[1];
      if (mx * mx + my * my <= r * r) return true;
    }
  }
  return false;
}

// Full drawing editor: canvas + toolbar. onChange gets {w,h,strokes,paper} after every action.
export function DrawingEditor({ value, onChange }) {
  const [box, setBox] = useState(null);
  const [strokes, setStrokes] = useState((value && value.strokes) || []);
  const [hist, setHist] = useState({ stack: [(value && value.strokes) || []], i: 0 });
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(PEN_COLORS[0]);
  const [size, setSize] = useState(4);
  const [paper, setPaper] = useState((value && value.paper) || 'ruled');
  const [live, setLive] = useState(null);

  const logical = value && value.w ? { w: value.w, h: value.h } : box;
  const R = useRef({});
  R.current = { tool, color, size, strokes, logical, box, hist, paper };
  const pts = useRef([]);
  const raf = useRef(null);
  const work = useRef(null);
  const erased = useRef(false);

  const emit = (next, pap) => { const l = R.current.logical; if (l) onChange({ w: l.w, h: l.h, strokes: next, paper: pap }); };
  const commit = (next) => {
    const h = R.current.hist;
    const stack = h.stack.slice(0, h.i + 1).concat([next]);
    setHist({ stack, i: stack.length - 1 });
    setStrokes(next);
    emit(next, R.current.paper);
  };
  const undo = () => { const h = hist; if (h.i > 0) { setHist({ ...h, i: h.i - 1 }); setStrokes(h.stack[h.i - 1]); emit(h.stack[h.i - 1], paper); } };
  const redo = () => { const h = hist; if (h.i < h.stack.length - 1) { setHist({ ...h, i: h.i + 1 }); setStrokes(h.stack[h.i + 1]); emit(h.stack[h.i + 1], paper); } };
  const cyclePaper = () => { const n = paper === 'ruled' ? 'grid' : paper === 'grid' ? 'plain' : 'ruled'; setPaper(n); emit(strokes, n); };

  const toPt = (e) => {
    const { box: b, logical: l } = R.current;
    return [r1((e.nativeEvent.locationX * l.w) / b.w), r1((e.nativeEvent.locationY * l.h) / b.h)];
  };
  const scale = () => (R.current.logical && R.current.box ? R.current.logical.w / R.current.box.w : 1);
  const eraseAt = (p) => {
    const rad = (R.current.size * 2 + 8) * scale();
    const next = work.current.filter((s) => !hit(s, p, rad));
    if (next.length !== work.current.length) { work.current = next; erased.current = true; setStrokes(next); }
  };
  const style = () => {
    const { tool: t, color: c, size: sz } = R.current;
    const k = scale();
    return t === 'highlighter' ? { color: c, width: r1(sz * 3 * k), opacity: 0.35 } : { color: c, width: r1(sz * k), opacity: 1 };
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        if (!R.current.box || !R.current.logical) return;
        const p = toPt(e);
        pts.current = [p];
        erased.current = false;
        if (R.current.tool === 'eraser') { work.current = R.current.strokes; eraseAt(p); }
        else setLive({ ...style(), pts: [p] });
      },
      onPanResponderMove: (e) => {
        if (!R.current.box || !R.current.logical || !pts.current.length) return;
        const p = toPt(e);
        if (R.current.tool === 'eraser') { eraseAt(p); return; }
        const last = pts.current[pts.current.length - 1];
        if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 1.2) return;
        pts.current.push(p);
        if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = null; setLive((l) => (l ? { ...l, pts: pts.current.slice() } : l)); });
      },
      onPanResponderRelease: () => {
        if (!R.current.logical) return;
        if (R.current.tool === 'eraser') { if (erased.current) commit(work.current); }
        else if (pts.current.length) commit(R.current.strokes.concat([{ id: uid(), ...style(), pts: pts.current.slice() }]));
        pts.current = [];
        setLive(null);
      },
    })
  ).current;

  const ToolBtn = ({ name, on, active, disabled }) => (
    <TouchableOpacity onPress={on} disabled={disabled} style={{ width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 6, backgroundColor: active ? C.primary : C.card, opacity: disabled ? 0.3 : 1 }}>
      <Ionicons name={name} size={21} color={active ? '#fff' : C.text} />
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, margin: 12, borderRadius: 16, overflow: 'hidden', backgroundColor: C.paper, borderWidth: 1, borderColor: C.line }}
        onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setBox((b) => (b && b.w === width && b.h === height ? b : { w: width, h: height })); }}>
        {box && logical ? (
          <View style={{ flex: 1 }} {...pan.panHandlers}>
            <View pointerEvents="none" style={{ flex: 1 }}>
              <Svg width={box.w} height={box.h} viewBox={`0 0 ${logical.w} ${logical.h}`} preserveAspectRatio="none">
                <Paper w={logical.w} h={logical.h} paper={paper} />
                {strokes.map((s) => <StrokePath key={s.id} stroke={s} />)}
                {live ? <StrokePath stroke={{ ...live, id: 'live' }} /> : null}
              </Svg>
            </View>
          </View>
        ) : null}
      </View>

      <View style={{ backgroundColor: C.bg, paddingHorizontal: 12, paddingBottom: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          <ToolBtn name="arrow-undo" on={undo} disabled={hist.i === 0} />
          <ToolBtn name="arrow-redo" on={redo} disabled={hist.i >= hist.stack.length - 1} />
          <View style={{ width: 1, backgroundColor: C.line, marginHorizontal: 6 }} />
          <ToolBtn name="create" on={() => setTool('pen')} active={tool === 'pen'} />
          <ToolBtn name="brush" on={() => setTool('highlighter')} active={tool === 'highlighter'} />
          <ToolBtn name="trash-bin-outline" on={() => setTool('eraser')} active={tool === 'eraser'} />
          <View style={{ width: 1, backgroundColor: C.line, marginHorizontal: 6 }} />
          <ToolBtn name="grid-outline" on={cyclePaper} />
          <ToolBtn name="close-circle-outline" on={() => strokes.length && commit([])} disabled={!strokes.length} />
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          {PEN_COLORS.map((c) => (
            <TouchableOpacity key={c} onPress={() => { setColor(c); if (tool === 'eraser') setTool('pen'); }}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, borderWidth: color === c && tool !== 'eraser' ? 3 : 0, borderColor: '#fff', ...(color === c && tool !== 'eraser' ? { elevation: 4, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3 } : {}) }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>{tool === 'eraser' ? 'ERASER SIZE' : 'SIZE'}</Text>
          {SIZES.map((sz) => (
            <TouchableOpacity key={sz} onPress={() => setSize(sz)} style={{ width: 44, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: size === sz ? C.primarySoft : 'transparent' }}>
              <View style={{ width: Math.max(sz * 1.6, 6), height: Math.max(sz * 1.6, 6), borderRadius: 20, backgroundColor: size === sz ? C.primary : C.muted }} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}
