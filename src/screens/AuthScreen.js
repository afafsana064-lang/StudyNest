import React, { useState } from 'react';
import { View, Text, Image, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Field, Btn } from '../components/UI';
import { useAuth } from '../auth';
import { C } from '../theme';

export default function AuthScreen() {
  const { signIn, signUp, cloudEnabled } = useAuth();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr(''); setBusy(true);
    try { const e = mode === 'in' ? await signIn(email, pw) : await signUp(name, email, pw); if (e) setErr(e); }
    catch (e) { setErr('Something went wrong. Check your internet and try again.'); }
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.navy }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', paddingTop: insets.top + 40, paddingBottom: 34 }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 92, height: 92, borderRadius: 24 }} />
          <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 14 }}>StudyNest</Text>
          <Text style={{ color: '#B9BEE6', marginTop: 4 }}>Your academic life, in one place</Text>
        </View>
        <View style={{ flex: 1, backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, marginBottom: 4 }}>{mode === 'in' ? 'Welcome back' : 'Create your account'}</Text>
          <Text style={{ color: C.muted, marginBottom: 20 }}>{mode === 'in' ? 'Sign in to continue' : 'Join StudyNest in a minute'}</Text>
          {mode === 'up' ? <Field label="Full name" value={name} onChangeText={setName} placeholder="Your name" /> : null}
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@college.edu" autoCapitalize="none" keyboardType="email-address" />
          <Field label="Password" value={pw} onChangeText={setPw} placeholder="At least 6 characters" secureTextEntry autoCapitalize="none" />
          {err ? <Text style={{ color: err.startsWith('Account created') ? C.success : C.danger, marginBottom: 12, fontWeight: '600' }}>{err}</Text> : null}
          <Btn title={busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'} onPress={submit} disabled={busy} />
          <Text onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }} style={{ textAlign: 'center', color: C.primary, fontWeight: '700', marginTop: 18 }}>
            {mode === 'in' ? "New here? Create an account" : 'Already have an account? Sign in'}
          </Text>
          {!cloudEnabled ? <Text style={{ textAlign: 'center', color: C.muted, fontSize: 12, marginTop: 22 }}>Demo mode: your account and data are stored on this phone.</Text> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
