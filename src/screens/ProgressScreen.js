import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { Header, Card, SectionTitle, BarChart, Chip, Btn, ProgressBar } from '../components/UI';
import { useData } from '../store';
import { C } from '../theme';
import { DAYS, isoDay, lastDays, subjectColor, pad } from '../utils';

export default function ProgressScreen() {
  const { data, add } = useData();
  const [subject, setSubject] = useState('General');
  const [startAt, setStartAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const tick = useRef(null);

  useEffect(() => { if (startAt) { tick.current = setInterval(() => setNow(Date.now()), 1000); } return () => clearInterval(tick.current); }, [startAt]);

  const days = lastDays(7);
  const keys = days.map(isoDay);
  const subjects = ['General', ...Array.from(new Set([...data.classes.map((c) => c.subject), ...data.notebooks.map((n) => n.subject).filter(Boolean)]))];
  const tasksPerDay = keys.map((k, i) => ({ label: DAYS[(days[i].getDay() + 6) % 7], value: data.tasks.filter((t) => t.done && t.doneAt && isoDay(new Date(t.doneAt)) === k).length, highlight: i === 6 }));
  const minsPerDay = keys.map((k, i) => ({ label: DAYS[(days[i].getDay() + 6) % 7], value: data.sessions.filter((s) => s.date === k).reduce((a, s) => a + s.minutes, 0), highlight: i === 6 }));
  const totalMins = minsPerDay.reduce((a, d) => a + d.value, 0);
  const doneWeek = tasksPerDay.reduce((a, d) => a + d.value, 0);
  const totalTasks = data.tasks.length;
  const doneAll = data.tasks.filter((t) => t.done).length;
  const goal = data.profile.weeklyGoal || 600;
  const bySubject = {};
  data.sessions.filter((s) => keys.includes(s.date)).forEach((s) => { bySubject[s.subject] = (bySubject[s.subject] || 0) + s.minutes; });
  const subjRows = Object.entries(bySubject).sort((a, b) => b[1] - a[1]);
  const elapsed = startAt ? Math.floor((now - startAt) / 1000) : 0;
  const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

  const log = (minutes) => add('sessions', { date: isoDay(), minutes, subject });
  const stop = () => {
    const mins = Math.round(elapsed / 60);
    setStartAt(null);
    if (mins < 1) Alert.alert('Too short', 'Study at least a minute to log a session.');
    else { log(mins); Alert.alert('Great work! 🎉', `Logged ${mins} minute${mins > 1 ? 's' : ''} of ${subject}.`); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Progress" subtitle="Your last 7 days" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Card style={{ backgroundColor: C.navy }}>
          <Text style={{ color: '#B9BEE6', fontWeight: '700', fontSize: 12 }}>STUDY TIMER</Text>
          <Text style={{ color: '#fff', fontSize: 44, fontWeight: '800', marginVertical: 8, fontVariant: ['tabular-nums'] }}>
            {pad(Math.floor(elapsed / 3600))}:{pad(Math.floor((elapsed % 3600) / 60))}:{pad(elapsed % 60)}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
            {subjects.map((s) => <Chip key={s} label={s} active={subject === s} color={C.accent} onPress={() => !startAt && setSubject(s)} />)}
          </View>
          {startAt ? <Btn title="Stop & save session" icon="stop-circle" onPress={stop} style={{ backgroundColor: C.accent }} /> : <Btn title="Start studying" icon="play-circle" onPress={() => { setNow(Date.now()); setStartAt(Date.now()); }} />}
        </Card>

        <View style={{ flexDirection: 'row', marginBottom: 12 }}>
          {[15, 30, 60].map((m) => <Btn key={m} kind="soft" title={`+${m} min`} onPress={() => { log(m); Alert.alert('Logged', `Added ${m} minutes of ${subject}.`); }} style={{ flex: 1, marginRight: m === 60 ? 0 : 8, height: 44 }} />)}
        </View>

        <View style={{ flexDirection: 'row' }}>
          <Card style={{ flex: 1, marginRight: 6 }}>
            <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>STUDIED</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, marginTop: 4 }}>{fmtMin(totalMins)}</Text>
            <View style={{ marginTop: 8 }}><ProgressBar pct={(totalMins / goal) * 100} color={C.primary} /></View>
          </Card>
          <Card style={{ flex: 1, marginLeft: 6 }}>
            <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>TASKS DONE</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, marginTop: 4 }}>{doneWeek} <Text style={{ fontSize: 13, color: C.muted }}>this week</Text></Text>
            <View style={{ marginTop: 8 }}><ProgressBar pct={totalTasks ? (doneAll / totalTasks) * 100 : 0} color={C.success} /></View>
          </Card>
        </View>

        <SectionTitle title="Study time per day" />
        <Card><BarChart data={minsPerDay} format={(v) => (v >= 60 ? (v / 60).toFixed(1) + 'h' : v + 'm')} /></Card>

        <SectionTitle title="Tasks completed per day" />
        <Card><BarChart data={tasksPerDay} color={C.success} height={110} /></Card>

        <SectionTitle title="By subject" />
        <Card>
          {subjRows.length === 0 ? <Text style={{ color: C.muted, textAlign: 'center' }}>Log a study session to see your subjects here.</Text> :
            subjRows.map(([s, m]) => (
              <View key={s} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ fontWeight: '700', color: C.text }}>{s}</Text><Text style={{ color: C.muted, fontWeight: '600' }}>{fmtMin(m)}</Text>
                </View>
                <ProgressBar pct={(m / subjRows[0][1]) * 100} color={subjectColor(s)} />
              </View>
            ))}
        </Card>
      </ScrollView>
    </View>
  );
}
