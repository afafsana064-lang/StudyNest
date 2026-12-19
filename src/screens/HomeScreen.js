import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Header, IconBtn, Card, SectionTitle, ProgressBar, Empty } from '../components/UI';
import { useData } from '../store';
import { C, R } from '../theme';
import { greeting, dayIndex, fmtTime, toMinutes, isoDay, daysFromToday, dueLabel, subjectColor, lastDays, noteText } from '../utils';

export default function HomeScreen() {
  const nav = useNavigation();
  const { data, patch } = useData();
  const today = dayIndex();
  const classes = data.classes.filter((c) => c.day === today).sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const pending = data.tasks.filter((t) => !t.done);
  const deadlines = pending.filter((t) => t.due && daysFromToday(t.due) <= 7).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
  const topTasks = pending.filter((t) => t.kind === 'task').sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])).slice(0, 4);
  const week = lastDays(7).map(isoDay);
  const doneWeek = data.tasks.filter((t) => t.done && t.doneAt && week.includes(isoDay(new Date(t.doneAt)))).length;
  const minsWeek = data.sessions.filter((s) => week.includes(s.date)).reduce((a, s) => a + s.minutes, 0);
  const goal = data.profile.weeklyGoal || 600;
  const pct = Math.round((minsWeek / goal) * 100);
  const recent = [...data.notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const first = (data.profile.name || '').split(' ')[0] || 'there';

  const Stat = ({ icon, n, label, color, bg }) => (
    <View style={{ flex: 1, backgroundColor: bg, borderRadius: R.md, padding: 14, marginHorizontal: 4 }}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={{ fontSize: 26, fontWeight: '800', color: C.text, marginTop: 8 }}>{n}</Text>
      <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={`${greeting()}, ${first}`} subtitle={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        right={<><IconBtn name="notifications-outline" onPress={() => nav.navigate('Reminders')} /><IconBtn name="person-outline" onPress={() => nav.navigate('Profile')} /></>} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>
          <Stat icon="school" n={classes.length} label="Classes today" color={C.primary} bg={C.primarySoft} />
          <Stat icon="checkbox" n={pending.length} label="Pending" color={C.accent} bg={C.accentSoft} />
          <Stat icon="flag" n={deadlines.length} label="Due this week" color={C.danger} bg={C.dangerSoft} />
        </View>

        <Card style={{ marginTop: 16, backgroundColor: C.navy }}>
          <Text style={{ color: '#B9BEE6', fontWeight: '700', fontSize: 12 }}>WEEKLY STUDY PROGRESS</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 6, marginBottom: 12 }}>
            <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800' }}>{Math.floor(minsWeek / 60)}h {minsWeek % 60}m</Text>
            <Text style={{ color: '#B9BEE6', marginLeft: 8, marginBottom: 6 }}>of {Math.round(goal / 60)}h goal</Text>
          </View>
          <ProgressBar pct={pct} color={C.accent} height={10} />
          <Text style={{ color: '#B9BEE6', marginTop: 10, fontSize: 13 }}>{doneWeek} tasks completed this week · {Math.min(pct, 100)}% of goal</Text>
        </Card>

        <SectionTitle title="Today's schedule" action="Timetable" onAction={() => nav.navigate('Timetable')} />
        {classes.length === 0 ? <Card><Empty icon="cafe-outline" text="No classes today. Add them in the Timetable tab." /></Card> :
          classes.map((c) => {
            const live = nowMin >= toMinutes(c.start) && nowMin < toMinutes(c.end);
            return (
              <Card key={c.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 5, height: 42, borderRadius: 3, backgroundColor: subjectColor(c.subject), marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>{c.subject}</Text>
                  <Text style={{ color: C.muted, marginTop: 2 }}>{fmtTime(c.start)} – {fmtTime(c.end)}{c.room ? ` · ${c.room}` : ''}</Text>
                </View>
                {live ? <Text style={{ color: C.success, fontWeight: '800', fontSize: 12 }}>● NOW</Text> : null}
              </Card>
            );
          })}

        <SectionTitle title="Pending tasks" action="See all" onAction={() => nav.navigate('Tasks')} />
        {topTasks.length === 0 ? <Card><Empty icon="checkmark-done-outline" text="You're all caught up!" /></Card> :
          topTasks.map((t) => (
            <Card key={t.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity onPress={() => patch('tasks', t.id, { done: true, doneAt: Date.now() })}>
                <Ionicons name="ellipse-outline" size={26} color={t.priority === 'high' ? C.danger : t.priority === 'medium' ? C.accent : C.success} />
              </TouchableOpacity>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '700', color: C.text, fontSize: 15 }}>{t.title}</Text>
                {t.due ? <Text style={{ color: daysFromToday(t.due) < 0 ? C.danger : C.muted, fontSize: 12, marginTop: 2 }}>{dueLabel(t.due)}</Text> : null}
              </View>
            </Card>
          ))}

        <SectionTitle title="Upcoming deadlines" />
        {deadlines.length === 0 ? <Card><Empty icon="calendar-clear-outline" text="No deadlines in the next 7 days." /></Card> :
          deadlines.map((t) => (
            <Card key={t.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: t.kind === 'assignment' ? C.primarySoft : C.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={t.kind === 'assignment' ? 'document-text' : 'checkbox'} size={22} color={t.kind === 'assignment' ? C.primary : C.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '700', color: C.text }}>{t.title}</Text>
                <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{t.subject ? t.subject + ' · ' : ''}{dueLabel(t.due)}</Text>
              </View>
            </Card>
          ))}

        <SectionTitle title="Notebook" action="Open" onAction={() => nav.navigate('Notebook')} />
        {recent.length === 0 ? (
          <Card onPress={() => nav.navigate('Notebook')}><Empty icon="book-outline" text="Create your first notebook and start writing." /></Card>
        ) : recent.map((n) => (
          <Card key={n.id} onPress={() => nav.navigate('NoteEditor', { noteId: n.id })} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={n.kind === 'drawing' ? 'brush' : 'document-text'} size={22} color={C.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', color: C.text }} numberOfLines={1}>{n.title || 'Untitled'}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }} numberOfLines={1}>{n.kind === 'drawing' ? 'Drawing note' : noteText(n) || 'Empty note'}</Text>
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
