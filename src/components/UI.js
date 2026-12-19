import React from 'react';
import { View, Text, TouchableOpacity, TextInput, Modal, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C, R, shadow } from '../theme';

export function Header({ title, subtitle, left, right, onBack, dark }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.header, { paddingTop: insets.top + 10 }, dark && { backgroundColor: C.navy }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={s.iconBtn}><Ionicons name="chevron-back" size={22} color={C.text} /></TouchableOpacity>
        ) : left || null}
        <View style={{ flex: 1, marginLeft: onBack ? 6 : 0 }}>
          <Text style={s.title} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={s.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row' }}>{right}</View>
      </View>
    </View>
  );
}

export function IconBtn({ name, onPress, color = C.text, bg = C.card, size = 20, style, disabled }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} style={[s.iconBtn, { backgroundColor: bg, opacity: disabled ? 0.35 : 1 }, style]}>
      <Ionicons name={name} size={size} color={color} />
    </TouchableOpacity>
  );
}

export function Card({ children, style, onPress, onLongPress }) {
  const Comp = onPress || onLongPress ? TouchableOpacity : View;
  return <Comp activeOpacity={0.85} onPress={onPress} onLongPress={onLongPress} style={[s.card, style]}>{children}</Comp>;
}

export function Btn({ title, onPress, kind = 'primary', icon, style, disabled }) {
  const bg = kind === 'primary' ? C.primary : kind === 'danger' ? C.dangerSoft : C.primarySoft;
  const fg = kind === 'primary' ? '#fff' : kind === 'danger' ? C.danger : C.primary;
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={0.85} style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }, style]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 6 }} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Field({ label, style, ...props }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={C.muted} {...props} style={[s.input, props.multiline && { height: 90, textAlignVertical: 'top' }, style]} />
    </View>
  );
}

export function Chip({ label, active, onPress, color = C.primary, style }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, active && { backgroundColor: color, borderColor: color }, style]}>
      <Text style={{ color: active ? '#fff' : C.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Seg({ options, value, onChange }) {
  return (
    <View style={s.seg}>
      {options.map((o) => (
        <TouchableOpacity key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && s.segActive]}>
          <Text style={{ fontWeight: '700', color: value === o.value ? C.primary : C.muted }}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function Fab({ onPress, icon = 'add' }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={s.fab}>
      <Ionicons name={icon} size={28} color="#fff" />
    </TouchableOpacity>
  );
}

export function SectionTitle({ title, action, onAction }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 10 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: C.text }}>{title}</Text>
      {action ? <TouchableOpacity onPress={onAction}><Text style={{ color: C.primary, fontWeight: '700' }}>{action}</Text></TouchableOpacity> : null}
    </View>
  );
}

export function Empty({ icon = 'sparkles-outline', text }) {
  return (
    <View style={{ alignItems: 'center', padding: 28 }}>
      <Ionicons name={icon} size={38} color={C.muted} />
      <Text style={{ color: C.muted, marginTop: 8, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

export function Sheet({ visible, onClose, title, children }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}><View style={{ flex: 1, backgroundColor: 'rgba(20,24,50,0.45)' }} /></Pressable>
        <View style={s.sheet}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>{title}</Text>
            <IconBtn name="close" onPress={onClose} bg={C.bg} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}<View style={{ height: 20 }} /></ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ProgressBar({ pct, color = C.primary, height = 8 }) {
  return (
    <View style={{ height, backgroundColor: C.line, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function BarChart({ data, color = C.primary, height = 130, format = (v) => String(v) }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: height + 38 }}>
      {data.map((d, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: 10, color: C.muted, marginBottom: 3 }}>{d.value ? format(d.value) : ''}</Text>
          <View style={{ width: '58%', height: Math.max(4, (d.value / max) * height), backgroundColor: d.highlight ? C.accent : color, borderRadius: 8, opacity: d.value ? 1 : 0.25 }} />
          <Text style={{ fontSize: 11, color: d.highlight ? C.text : C.muted, fontWeight: d.highlight ? '800' : '500', marginTop: 6 }}>{d.label}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12, backgroundColor: C.bg },
  title: { fontSize: 26, fontWeight: '800', color: C.text },
  subtitle: { fontSize: 13, color: C.muted, marginTop: 2 },
  iconBtn: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 8, ...shadow, shadowOpacity: 0.05, elevation: 1 },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: 16, marginBottom: 12, ...shadow },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 50, borderRadius: 14, paddingHorizontal: 18 },
  label: { fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 6 },
  input: { backgroundColor: C.bg, borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 16, color: C.text, borderWidth: 1, borderColor: C.line },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, marginRight: 8, marginBottom: 8 },
  seg: { flexDirection: 'row', backgroundColor: '#E9EAF5', borderRadius: 14, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11 },
  segActive: { backgroundColor: '#fff', ...shadow, shadowOpacity: 0.06, elevation: 1 },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 20, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', ...shadow, shadowOpacity: 0.25, elevation: 6 },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: '88%' },
});
