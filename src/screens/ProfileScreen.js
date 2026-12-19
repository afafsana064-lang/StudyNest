import React, { useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { Header, Card, Field, Btn } from '../components/UI';
import { useData } from '../store';
import { useAuth } from '../auth';
import { C } from '../theme';

export default function ProfileScreen({ navigation }) {
  const { data, update, sync } = useData();
  const { user, signOut, cloudEnabled } = useAuth();
  const [p, setP] = useState({ ...data.profile, weeklyGoal: String(Math.round((data.profile.weeklyGoal || 600) / 60)) });
  const initial = (p.name || user.email || '?')[0].toUpperCase();
  const save = () => {
    const goal = Math.max(1, parseInt(p.weeklyGoal, 10) || 10) * 60;
    update((d) => ({ ...d, profile: { ...d.profile, name: p.name.trim(), course: p.course.trim(), year: p.year.trim(), weeklyGoal: goal } }));
    Alert.alert('Saved', 'Your profile was updated.');
  };
  const syncText = !cloudEnabled ? 'Saved on this phone (demo mode)' : sync === 'synced' ? 'Synced to the cloud' : sync === 'syncing' ? 'Syncing…' : 'Cloud sync problem – will retry on next change';
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Profile" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <View style={{ width: 86, height: 86, borderRadius: 30, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800' }}>{initial}</Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginTop: 10 }}>{p.name || 'Student'}</Text>
          <Text style={{ color: C.muted }}>{user.email}</Text>
          <Text style={{ color: sync === 'error' ? C.danger : C.success, marginTop: 6, fontWeight: '700', fontSize: 12 }}>● {syncText}</Text>
        </View>
        <Card>
          <Field label="Full name" value={p.name} onChangeText={(v) => setP({ ...p, name: v })} />
          <Field label="Course / Branch" value={p.course} onChangeText={(v) => setP({ ...p, course: v })} placeholder="e.g. B.Tech Computer Science" />
          <Field label="Year" value={p.year} onChangeText={(v) => setP({ ...p, year: v })} placeholder="e.g. First year" />
          <Field label="Weekly study goal (hours)" value={p.weeklyGoal} onChangeText={(v) => setP({ ...p, weeklyGoal: v.replace(/[^0-9]/g, '') })} keyboardType="number-pad" />
          <Btn title="Save profile" onPress={save} />
        </Card>
        <Btn kind="danger" title="Log out" icon="log-out-outline" onPress={() => Alert.alert('Log out?', 'Your data stays saved.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: signOut }])} />
      </ScrollView>
    </View>
  );
}
