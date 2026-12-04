import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../components/UI';
import { User } from '../../types';

export default function LoginScreen() {
  const [step, setStep]     = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp]       = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const refs = useRef<TextInput[]>([]);
  const login = useAuthStore(s => s.login);

  const handleSendOtp = async () => {
    const clean = mobile.replace(/\D/g, '');
    if (clean.length < 10) { Alert.alert('Error', 'Enter a valid 10-digit mobile number'); return; }
    setLoading(true);
    try {
      const r = await api.post('/auth/send-otp', { mobile: clean });
      setDevOtp(r.data.dev_otp ?? '');
      if (r.data.dev_otp) {
        const digits = String(r.data.dev_otp).split('');
        setOtp(digits.concat(Array(6 - digits.length).fill('')));
      }
      setStep('otp');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) { Alert.alert('Error', 'Enter the 6-digit OTP'); return; }
    setLoading(true);
    try {
      const r = await api.post<{ token: string; user: User }>('/auth/verify-otp', {
        mobile: mobile.replace(/\D/g, ''), otp: code,
      });
      login(r.data.token, r.data.user);
    } catch (e: any) {
      Alert.alert('Invalid OTP', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (val: string, idx: number) => {
    const v = val.replace(/\D/g, '').slice(-1);
    const next = [...otp]; next[idx] = v; setOtp(next);
    if (v && idx < 5) refs.current[idx + 1]?.focus();
    if (idx === 5 && v) setTimeout(handleVerify, 100);
  };

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={s.logoBox}><Text style={s.logoTxt}>SP</Text></View>
        <Text style={s.title}>SocietyPro</Text>
        <Text style={s.sub}>Smart Society Management</Text>

        {step === 'mobile' ? (
          <>
            <Text style={s.label}>Mobile Number</Text>
            <TextInput
              style={s.input}
              placeholder="9999000001"
              keyboardType="phone-pad"
              maxLength={10}
              value={mobile}
              onChangeText={setMobile}
              onSubmitEditing={handleSendOtp}
              placeholderTextColor={Colors.text3}
            />

            <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleSendOtp} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Get OTP →</Text>}
            </TouchableOpacity>

            <View style={s.demoBox}>
              <Text style={s.demoTitle}>Demo Logins</Text>
              {[
                ['9999000000', 'Super Admin (all access)'],
                ['9999000001', 'Society Admin'],
                ['9999000002', 'Flat Owner (A-101)'],
                ['9999000006', 'Tenant (A-201)'],
                ['9999000008', 'Security Guard'],
              ].map(([mob, lbl]) => (
                <TouchableOpacity key={mob} onPress={() => setMobile(mob)} style={s.demoRow}>
                  <Text style={s.demoMob}>{mob}</Text>
                  <Text style={s.demoLbl}>{lbl}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : (
          <>
            <Text style={[s.label, { textAlign: 'center' }]}>OTP sent to <Text style={{ fontWeight: '700' }}>{mobile}</Text></Text>

            {devOtp ? (
              <View style={s.devBox}>
                <Text style={s.devTxt}>🔑 Dev OTP: <Text style={{ fontWeight: '800' }}>{devOtp}</Text></Text>
              </View>
            ) : null}

            <View style={s.otpRow}>
              {otp.map((d, i) => (
                <TextInput
                  key={i}
                  ref={r => { if (r) refs.current[i] = r; }}
                  style={s.otpBox}
                  keyboardType="number-pad"
                  maxLength={1}
                  value={d}
                  onChangeText={v => handleOtpChange(v, i)}
                  onKeyPress={({ nativeEvent }) => {
                    if (nativeEvent.key === 'Backspace' && !otp[i] && i > 0) refs.current[i - 1]?.focus();
                  }}
                  selectTextOnFocus
                />
              ))}
            </View>

            <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleVerify} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Verify & Login</Text>}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => { setStep('mobile'); setOtp(['','','','','','']); }} style={{ marginTop: 14, alignSelf: 'center' }}>
              <Text style={{ color: Colors.blue, fontSize: 13 }}>← Change number</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: '#1a237e' },
  scroll:    { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoBox:   { width: 64, height: 64, borderRadius: 18, backgroundColor: Colors.blue, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  logoTxt:   { color: '#fff', fontWeight: '900', fontSize: 24 },
  title:     { fontSize: 26, fontWeight: '800', textAlign: 'center', color: '#fff', marginBottom: 4 },
  sub:       { fontSize: 13, textAlign: 'center', color: 'rgba(255,255,255,0.65)', marginBottom: 28 },
  label:     { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.8)', marginBottom: 8 },
  input:     { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14, fontSize: 18, fontWeight: '700', textAlign: 'center', letterSpacing: 4, marginBottom: 14 },
  btn:       { backgroundColor: Colors.blue, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginBottom: 8 },
  btnDisabled:{ opacity: 0.6 },
  btnTxt:    { color: '#fff', fontWeight: '700', fontSize: 15 },
  otpRow:    { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 18 },
  otpBox:    { width: 44, height: 54, backgroundColor: '#fff', borderRadius: 10, fontSize: 22, fontWeight: '800', textAlign: 'center', borderWidth: 2, borderColor: 'transparent' },
  devBox:    { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: 10, marginBottom: 14, alignItems: 'center' },
  devTxt:    { color: '#fff', fontSize: 14 },
  demoBox:   { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 14, marginTop: 16 },
  demoTitle: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  demoRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  demoMob:   { color: '#fff', fontWeight: '700', fontSize: 13, width: 110, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  demoLbl:   { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
});
