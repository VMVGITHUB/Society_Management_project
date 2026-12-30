import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TextInput, Alert, StyleSheet, RefreshControl } from 'react-native';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Loading, Btn, Card, CardTitle, Row, Divider } from '../../components/UI';
import { BankAccount } from '../../types';

export default function BankScreen() {
  const { societyId, user } = useAuthStore();
  const isAdmin = user?.role === 'SOCIETY_ADMIN';
  const [bank, setBank]     = useState<BankAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm]     = useState<any>({});

  const load = useCallback(async () => {
    try {
      const r = await api.get<BankAccount>(`/bank/${societyId}`);
      setBank(r.data);
      if (r.data) setForm({ account_holder: r.data.account_holder, ifsc_code: r.data.ifsc_code, bank_name: r.data.bank_name, account_type: r.data.account_type ?? 'SAVINGS' });
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const an  = form.account_number?.trim();
    const anc = form.confirm_account_number?.trim();
    if (!form.account_holder?.trim() || !an || !form.ifsc_code?.trim()) {
      Alert.alert('Error', 'Account holder, number and IFSC are required'); return;
    }
    if (an !== anc) { Alert.alert('Error', 'Account numbers do not match'); return; }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc_code.toUpperCase())) {
      Alert.alert('Error', 'Invalid IFSC format (e.g. HDFC0002341)'); return;
    }
    if (an.length < 8) { Alert.alert('Error', 'Account number must be at least 8 digits'); return; }
    setSaving(true);
    try {
      await api.post('/bank', {
        society_id: societyId,
        account_holder: form.account_holder,
        account_number: an,
        confirm_account_number: anc,
        ifsc_code: form.ifsc_code.toUpperCase(),
        bank_name: form.bank_name,
        account_type: form.account_type ?? 'SAVINGS',
      });
      Alert.alert('✅ Verified', 'Bank account linked and verified!');
      load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  if (loading) return <Loading />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>

      {bank ? (
        <View style={s.verifiedCard}>
          <Row style={{ marginBottom: 10 }}>
            <View style={s.bankIcon}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{(bank.bank_name ?? 'BNK').slice(0, 4)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.bankName}>{bank.bank_name ?? 'Bank'} — {bank.account_type}</Text>
              <Text style={s.bankAc}>{bank.account_number_masked}</Text>
              <Text style={s.bankIfsc}>IFSC: {bank.ifsc_code}</Text>
            </View>
            <View style={s.verBadge}><Text style={{ color: Colors.green, fontSize: 10, fontWeight: '700' }}>✓ Verified</Text></View>
          </Row>
          <Text style={s.bankHolder}>{bank.account_holder}</Text>
        </View>
      ) : (
        <View style={s.warnCard}>
          <Text style={s.warnTxt}>⚠️ No bank account linked. Resident payments cannot be settled without a verified bank account.</Text>
        </View>
      )}

      {isAdmin && (
        <Card style={{ marginTop: 4 }}>
          <CardTitle>{bank ? 'Update' : 'Link'} Bank Account</CardTitle>
          <View style={s.infoBox}>
            <Text style={s.infoTxt}>ℹ️ Enter account number twice for verification. IFSC format: HDFC0002341</Text>
          </View>

          {[
            { label: 'Account Holder Name *', key: 'account_holder', placeholder: 'Society CHS full legal name' },
            { label: 'Bank Name', key: 'bank_name', placeholder: 'HDFC Bank' },
            { label: 'IFSC Code *', key: 'ifsc_code', placeholder: 'HDFC0002341', upper: true },
          ].map(f => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.label}>{f.label}</Text>
              <TextInput
                style={s.input}
                placeholder={f.placeholder}
                value={form[f.key] ?? ''}
                onChangeText={v => setForm({ ...form, [f.key]: f.upper ? v.toUpperCase() : v })}
                autoCapitalize={f.upper ? 'characters' : 'words'}
                placeholderTextColor={Colors.text3}
              />
            </View>
          ))}

          <View style={{ marginBottom: 12 }}>
            <Text style={s.label}>Account Number *</Text>
            <TextInput style={s.input} placeholder="Enter account number" keyboardType="numeric" secureTextEntry value={form.account_number ?? ''} onChangeText={v => setForm({ ...form, account_number: v })} placeholderTextColor={Colors.text3} />
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={s.label}>Confirm Account Number *</Text>
            <TextInput style={s.input} placeholder="Re-enter account number" keyboardType="numeric" value={form.confirm_account_number ?? ''} onChangeText={v => setForm({ ...form, confirm_account_number: v })} placeholderTextColor={Colors.text3} />
          </View>

          <Text style={s.label}>Account Type</Text>
          <Row style={{ gap: 10, marginBottom: 18 }}>
            {['SAVINGS', 'CURRENT'].map(t => (
              <View key={t} style={{ flex: 1 }}>
                <Btn label={t} onPress={() => setForm({ ...form, account_type: t })} variant={(form.account_type ?? 'SAVINGS') === t ? 'primary' : 'default'} full />
              </View>
            ))}
          </Row>

          <Btn label={saving ? 'Verifying...' : `${bank ? 'Update' : 'Link'} Account`} onPress={save} variant="primary" full disabled={saving} />
        </Card>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  verifiedCard: { backgroundColor: Colors.greenLt, borderRadius: 12, borderWidth: 1, borderColor: '#c8e6c9', padding: 16, marginBottom: 14 },
  bankIcon:     { width: 44, height: 44, borderRadius: 8, backgroundColor: Colors.green, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  bankName:     { fontSize: 14, fontWeight: '700', color: Colors.text },
  bankAc:       { fontSize: 13, color: Colors.green, marginTop: 2, fontFamily: 'monospace' },
  bankIfsc:     { fontSize: 12, color: Colors.green },
  bankHolder:   { fontSize: 12, color: Colors.text2, marginTop: 6 },
  verBadge:     { backgroundColor: Colors.greenLt, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#c8e6c9' },
  warnCard:     { backgroundColor: Colors.amberLt, borderRadius: 12, borderWidth: 1, borderColor: '#ffe0b2', padding: 14, marginBottom: 14 },
  warnTxt:      { fontSize: 13, color: Colors.amber, lineHeight: 20 },
  infoBox:      { backgroundColor: Colors.blueLt, borderRadius: 8, padding: 10, marginBottom: 14 },
  infoTxt:      { fontSize: 12, color: Colors.blue, lineHeight: 18 },
  label:        { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  input:        { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
});
