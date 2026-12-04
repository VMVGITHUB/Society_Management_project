import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, Modal, TextInput, Alert, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, StatusBadge, Loading, Empty, Btn, Row, Avatar } from '../../components/UI';
import { Guard } from '../../types';

export default function GuardsScreen() {
  const { societyId } = useAuthStore();
  const [guards, setGuards]   = useState<Guard[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState<any>({ shift: 'MORNING' });
  const [saving, setSaving]   = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get<Guard[]>(`/guards?society_id=${societyId}`);
      setGuards(r.data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId]);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    const mobile = form.mobile?.replace(/\D/g, '');
    if (!mobile || mobile.length < 10) { Alert.alert('Error', 'Valid mobile required'); return; }
    setSaving(true);
    try {
      await api.post('/guards', { society_id: societyId, mobile, name: form.name, employee_id: form.employee_id, shift: form.shift, gate_assigned: form.gate_assigned });
      Alert.alert('Success', 'Guard added!'); setModal(false); setForm({ shift: 'MORNING' }); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const remove = (gid: number) => {
    Alert.alert('Remove Guard', 'Remove this guard from the roster?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try { await api.put(`/guards/${gid}`, { is_active: 0 }); load(); }
        catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const shiftColor: Record<string, string> = { MORNING: Colors.blue, AFTERNOON: Colors.amber, NIGHT: Colors.gray };

  const renderGuard = ({ item: g }: { item: Guard }) => (
    <View style={s.card}>
      <Row>
        <Avatar name={g.name} size={44} bg={shiftColor[g.shift] ?? Colors.guard} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{g.name ?? 'Unknown'}</Text>
          <Text style={s.sub}>{g.mobile}</Text>
          <Row style={{ marginTop: 4, gap: 6 }}>
            <StatusBadge status={g.shift} />
            {g.gate_assigned && <Text style={s.gate}>🚧 {g.gate_assigned}</Text>}
            {g.employee_id  && <Text style={s.gate}>ID: {g.employee_id}</Text>}
          </Row>
        </View>
        <TouchableOpacity onPress={() => remove(g.id)} style={s.removeBtn}>
          <Text style={{ color: Colors.red, fontSize: 12, fontWeight: '600' }}>Remove</Text>
        </TouchableOpacity>
      </Row>
    </View>
  );

  if (loading) return <Loading color={Colors.guard} />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <FlatList
        data={guards}
        keyExtractor={g => String(g.id)}
        renderItem={renderGuard}
        contentContainerStyle={{ padding: 14, paddingBottom: 90, gap: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.guard} />}
        ListEmptyComponent={<Empty message="No guards registered.\nTap + to add one." icon="🛡" />}
      />

      <TouchableOpacity style={[s.fab, { backgroundColor: Colors.guard }]} onPress={() => { setForm({ shift: 'MORNING' }); setModal(true); }}>
        <Text style={{ color: '#fff', fontSize: 22 }}>+</Text>
      </TouchableOpacity>

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: Colors.white }} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Add Guard</Text>

          {[
            { label: 'Mobile *', key: 'mobile', placeholder: '9876543210', keyType: 'phone-pad' },
            { label: 'Full Name', key: 'name', placeholder: "Guard's name" },
            { label: 'Employee ID', key: 'employee_id', placeholder: 'GRD-005' },
            { label: 'Gate Assigned', key: 'gate_assigned', placeholder: 'Main Gate' },
          ].map((f: any) => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.mLabel}>{f.label}</Text>
              <TextInput style={s.mInput} placeholder={f.placeholder} keyboardType={f.keyType ?? 'default'} value={form[f.key] ?? ''} onChangeText={v => setForm({ ...form, [f.key]: v })} placeholderTextColor={Colors.text3} />
            </View>
          ))}

          <Text style={s.mLabel}>Shift</Text>
          <Row style={{ gap: 8, marginBottom: 18 }}>
            {['MORNING', 'AFTERNOON', 'NIGHT'].map(sh => (
              <View key={sh} style={{ flex: 1 }}>
                <Btn label={sh} onPress={() => setForm({ ...form, shift: sh })} variant={form.shift === sh ? 'primary' : 'default'} full />
              </View>
            ))}
          </Row>

          <Btn label={saving ? 'Adding...' : 'Add Guard'} onPress={add} variant="primary" full disabled={saving} />
          <Btn label="Cancel" onPress={() => setModal(false)} full style={{ marginTop: 8 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  card:      { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  name:      { fontSize: 14, fontWeight: '700', color: Colors.text },
  sub:       { fontSize: 12, color: Colors.text2, marginTop: 2 },
  gate:      { fontSize: 11, color: Colors.text3 },
  removeBtn: { padding: 6 },
  fab:       { position: 'absolute', right: 20, bottom: 24, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  mTitle:    { fontSize: 18, fontWeight: '800', marginBottom: 18, color: Colors.text },
  mLabel:    { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  mInput:    { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
});
