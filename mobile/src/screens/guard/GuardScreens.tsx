import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, FlatList, RefreshControl, TouchableOpacity, TextInput, Modal, Alert, StyleSheet } from 'react-native';
import { api, timeAgo } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Card, CardTitle, StatCard, StatusBadge, Avatar, Loading, Empty, Btn, Row } from '../../components/UI';
import { DashboardStats, VisitorLog, Flat } from '../../types';

// ── Guard Dashboard ───────────────────────────────────────────────────────────
export function GuardDashboard({ navigation }: any) {
  const { societyId } = useAuthStore();
  const [stats, setStats]     = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get<DashboardStats>(`/dashboard/stats?society_id=${societyId}`);
      setStats(r.data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId]);

  useEffect(() => { load(); }, [load]);

  const doAction = async (vid: number, action: 'approve' | 'reject') => {
    try { await api.put(`/visitors/${vid}/${action}`, {}); load(); }
    catch (e: any) { Alert.alert('Error', e.message); }
  };

  if (loading) return <Loading color={Colors.guard} />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.guard} />}>

      {stats?.guard && (
        <View style={s.guardCard}>
          <Row>
            <Avatar name={stats.guard.name} size={44} bg={Colors.guard} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.guardName}>{stats.guard.name}</Text>
              <Text style={s.guardDetail}>🚧 {stats.guard.gate_assigned ?? 'Gate'} · Shift: {stats.guard.shift}</Text>
              <Text style={s.guardEmp}>ID: {stats.guard.employee_id ?? '—'}</Text>
            </View>
          </Row>
        </View>
      )}

      <Row style={{ gap: 10, marginBottom: 12 }}>
        <StatCard label="Pending" value={stats?.pending_count ?? 0} sub="awaiting approval" color={Colors.amber} />
        <StatCard label="Inside" value={stats?.inside_count ?? 0} sub="currently inside" color={Colors.green} />
        <StatCard label="Today" value={stats?.visitors_today ?? 0} sub="total entries" color={Colors.blue} />
      </Row>

      {/* Pending approvals */}
      <Card>
        <CardTitle>⚠️ Pending Approvals ({stats?.pending_count ?? 0})</CardTitle>
        {(stats?.pending_visitor_list ?? []).length === 0
          ? <Text style={{ color: Colors.text3, fontSize: 13, textAlign: 'center', padding: 12 }}>No pending approvals</Text>
          : (stats?.pending_visitor_list ?? []).map((v: any) => (
            <View key={v.id} style={[s.visCard, { borderLeftColor: Colors.amber }]}>
              <Row style={{ marginBottom: 8 }}>
                <Avatar name={v.visitor_name} size={38} bg={Colors.amberLt} style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={s.visName}>{v.visitor_name}</Text>
                  <Text style={s.visSub}>Flat {v.flat_number} · {v.visit_type}</Text>
                  {v.visitor_mobile ? <Text style={s.visSub}>{v.visitor_mobile}</Text> : null}
                </View>
              </Row>
              <Row style={{ gap: 8 }}>
                <Btn label="✓ Allow Entry" onPress={() => doAction(v.id, 'approve')} variant="success" size="sm" style={{ flex: 1 }} />
                <Btn label="✗ Deny" onPress={() => doAction(v.id, 'reject')} variant="danger" size="sm" style={{ flex: 1 }} />
              </Row>
            </View>
          ))
        }
      </Card>

      {/* Quick actions */}
      <Row style={{ gap: 10 }}>
        <TouchableOpacity style={[s.quickBtn, { backgroundColor: Colors.guard }]} onPress={() => navigation.navigate('GuardVisitors')}>
          <Text style={{ fontSize: 24 }}>📋</Text>
          <Text style={s.quickBtnTxt}>All Visitors</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.quickBtn, { backgroundColor: Colors.amberLt, borderWidth: 1, borderColor: Colors.amber }]} onPress={() => navigation.navigate('LogVisitor')}>
          <Text style={{ fontSize: 24 }}>➕</Text>
          <Text style={[s.quickBtnTxt, { color: Colors.amber }]}>Log Visitor</Text>
        </TouchableOpacity>
      </Row>
    </ScrollView>
  );
}

// ── Log Visitor ───────────────────────────────────────────────────────────────
export function LogVisitorScreen({ navigation }: any) {
  const { societyId } = useAuthStore();
  const [flats, setFlats]   = useState<Flat[]>([]);
  const [form, setForm]     = useState<any>({ visit_type: 'GUEST' });
  const [saving, setSaving] = useState(false);
  const [flatSearch, setFlatSearch] = useState('');

  useEffect(() => {
    api.get<Flat[]>(`/flats?society_id=${societyId}&page=1`)
      .then(r => setFlats(r.data))
      .catch(() => {});
  }, [societyId]);

  const filtered = flats.filter(f =>
    f.flat_number.toLowerCase().includes(flatSearch.toLowerCase()) ||
    (f.owner_name ?? '').toLowerCase().includes(flatSearch.toLowerCase())
  );

  const log = async () => {
    if (!form.visitor_name?.trim()) { Alert.alert('Error', 'Visitor name required'); return; }
    if (!form.flat_id) { Alert.alert('Error', 'Select a flat'); return; }
    setSaving(true);
    try {
      await api.post('/visitors', { ...form, flat_id: +form.flat_id, society_id: societyId });
      Alert.alert('✅ Logged', `${form.visitor_name} logged — awaiting resident approval`, [
        { text: 'Log Another', onPress: () => setForm({ visit_type: 'GUEST' }) },
        { text: 'View All', onPress: () => navigation.navigate('GuardVisitors') },
      ]);
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Card>
        <CardTitle>👤 New Visitor Entry</CardTitle>

        {[
          { label: 'Visitor Name *', key: 'visitor_name', placeholder: 'Full name', keyType: 'default' },
          { label: 'Mobile Number', key: 'visitor_mobile', placeholder: '9876543210', keyType: 'phone-pad' },
          { label: 'Vehicle Number', key: 'vehicle_number', placeholder: 'MH 12 AB 1234', keyType: 'default' },
          { label: 'Purpose of Visit', key: 'purpose', placeholder: 'Reason for visit', keyType: 'default' },
        ].map((f:any) => (
          <View key={f.key} style={{ marginBottom: 12 }}>
            <Text style={s.label}>{f.label}</Text>
            <TextInput style={s.input} placeholder={f.placeholder} keyboardType={f.keyType} value={form[f.key] ?? ''} onChangeText={v => setForm({ ...form, [f.key]: v })} placeholderTextColor={Colors.text3} />
          </View>
        ))}

        <Text style={s.label}>Visit Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {['GUEST','DELIVERY','VENDOR','CAB','STAFF'].map(vt => (
            <TouchableOpacity key={vt} style={[s.chip, (form.visit_type ?? 'GUEST') === vt && s.chipA]} onPress={() => setForm({ ...form, visit_type: vt })}>
              <Text style={[s.chipT, (form.visit_type ?? 'GUEST') === vt && s.chipTA]}>{vt}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={s.label}>Visiting Flat *</Text>
        <TextInput style={[s.input, { marginBottom: 8 }]} placeholder="Search flat or owner..." value={flatSearch} onChangeText={setFlatSearch} placeholderTextColor={Colors.text3} />
        <View style={{ maxHeight: 160, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, marginBottom: 14, overflow: 'hidden' }}>
          {filtered.slice(0, 10).map(f => (
            <TouchableOpacity key={f.id}
              style={[s.flatRow, form.flat_id === f.id && { backgroundColor: Colors.blueLt }]}
              onPress={() => { setForm({ ...form, flat_id: f.id }); setFlatSearch(f.flat_number); }}>
              <Text style={[s.flatNum, form.flat_id === f.id && { color: Colors.admin }]}>{f.flat_number}</Text>
              <Text style={s.flatOwner}>{f.owner_name ? '— ' + f.owner_name : ''} {f.wing_name ? '('+f.wing_name+')' : ''}</Text>
            </TouchableOpacity>
          ))}
          {filtered.length === 0 && <Text style={{ padding: 10, color: Colors.text3, fontSize: 12 }}>No flats found</Text>}
        </View>

        <Btn
          label={saving ? 'Logging...' : '📝 Log & Send for Approval'}
          onPress={log}
          variant="primary"
          full
          disabled={saving}
          style={{ backgroundColor: Colors.guard, borderColor: Colors.guard, paddingVertical: 14 }}
          textStyle={{ fontSize: 15 }}
        />
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  guardCard:  { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, borderTopWidth: 4, borderTopColor: Colors.guard, padding: 14, marginBottom: 12 },
  guardName:  { fontSize: 16, fontWeight: '800', color: Colors.text },
  guardDetail:{ fontSize: 12, color: Colors.text2, marginTop: 3 },
  guardEmp:   { fontSize: 11, color: Colors.text3, marginTop: 2 },
  visCard:    { backgroundColor: Colors.amberLt, borderRadius: 10, borderLeftWidth: 3, padding: 12, marginBottom: 8 },
  visName:    { fontSize: 14, fontWeight: '700', color: Colors.text },
  visSub:     { fontSize: 12, color: Colors.text2, marginTop: 2 },
  quickBtn:   { flex: 1, borderRadius: 12, padding: 16, alignItems: 'center', gap: 6 },
  quickBtnTxt:{ fontSize: 12, fontWeight: '700', color: '#fff', textAlign: 'center' },
  label:      { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  input:      { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
  chip:       { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: Colors.border },
  chipA:      { backgroundColor: Colors.guard, borderColor: Colors.guard },
  chipT:      { fontSize: 11, fontWeight: '600', color: Colors.text2 },
  chipTA:     { color: '#fff' },
  flatRow:    { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.white },
  flatNum:    { fontSize: 13, fontWeight: '700', color: Colors.text, width: 60 },
  flatOwner:  { fontSize: 12, color: Colors.text3, flex: 1 },
});
