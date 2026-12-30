import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, RefreshControl,
  Modal, TextInput, Alert, StyleSheet, ScrollView,
} from 'react-native';
import { api, timeAgo } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, StatusBadge, Avatar, Loading, Empty, Btn, Card, CardTitle, Divider, Row } from '../../components/UI';
import { VisitorLog, Flat } from '../../types';

export default function VisitorsScreen() {
  const { societyId, user } = useAuthStore();
  const role = user?.role ?? '';
  const [visitors, setVisitors]   = useState<VisitorLog[]>([]);
  const [flats, setFlats]         = useState<Flat[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]       = useState('ALL');
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState<any>({});
  const [saving, setSaving]       = useState(false);

  const load = useCallback(async () => {
    try {
      const url = role === 'SOCIETY_ADMIN'
        ? `/visitors?society_id=${societyId}&page=1`
        : `/visitors?page=1`;
      const r = await api.get<VisitorLog[]>(url);
      setVisitors(r.data);
      if (role === 'SOCIETY_ADMIN' || role === 'GUARD') {
        const fr = await api.get<Flat[]>(`/flats?society_id=${societyId}&page=1`);
        setFlats(fr.data);
      }
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId, role]);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'ALL' ? visitors : visitors.filter(v => v.status === filter);
  const pending  = visitors.filter(v => v.status === 'PENDING');

  const doAction = async (vid: number, action: 'approve' | 'reject' | 'exit') => {
    try {
      await api.put(`/visitors/${vid}/${action}`, {});
      load();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const logVisitor = async () => {
    if (!form.visitor_name?.trim()) { Alert.alert('Error', 'Visitor name required'); return; }
    if ((role === 'GUARD' || role === 'SOCIETY_ADMIN') && !form.flat_id) { Alert.alert('Error', 'Select a flat'); return; }
    setSaving(true);
    try {
      await api.post('/visitors', {
        visitor_name: form.visitor_name,
        visitor_mobile: form.visitor_mobile,
        vehicle_number: form.vehicle_number,
        visit_type: form.visit_type ?? 'GUEST',
        purpose: form.purpose,
        flat_id: form.flat_id ? +form.flat_id : undefined,
        society_id: societyId,
      });
      Alert.alert('Success', 'Visitor logged — awaiting resident approval');
      setModal(false); setForm({}); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const renderVisitor = ({ item: v }: { item: VisitorLog }) => {
    const isPending = v.status === 'PENDING';
    const canApprove = role === 'OWNER' || role === 'TENANT' || role === 'SOCIETY_ADMIN';
    const canApproveAsGuard = role === 'GUARD';
    return (
      <View style={[s.card, isPending && s.cardUrgent]}>
        <Row style={{ marginBottom: 8 }}>
          <View style={s.avatar}><Text style={s.avatarTxt}>{v.visitor_name[0]}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{v.visitor_name}</Text>
            <Text style={s.sub}>
              {v.flat_number ? `Flat ${v.flat_number} · ` : ''}{v.visit_type}
              {v.visitor_mobile ? ` · ${v.visitor_mobile}` : ''}
            </Text>
            {v.purpose ? <Text style={s.sub2}>{v.purpose}</Text> : null}
            <Text style={s.time}>{timeAgo(v.created_at)}</Text>
          </View>
          <StatusBadge status={v.status} />
        </Row>
        {isPending && (canApprove || canApproveAsGuard) && (
          <Row style={{ gap: 8, marginTop: 4 }}>
            <Btn label="✓ Approve" onPress={() => doAction(v.id, 'approve')} variant="success" size="sm" style={{ flex: 1 }} />
            <Btn label="✗ Reject" onPress={() => doAction(v.id, 'reject')} variant="danger" size="sm" style={{ flex: 1 }} />
          </Row>
        )}
        {(v.status === 'APPROVED' || v.status === 'INSIDE') && (role === 'GUARD' || role === 'SOCIETY_ADMIN') && (
          <Btn label="Log Exit ↗" onPress={() => doAction(v.id, 'exit')} size="sm" style={{ marginTop: 6 }} />
        )}
      </View>
    );
  };

  if (loading) return <Loading />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow} contentContainerStyle={{ gap: 8, padding: 10 }}>
        {['ALL', 'PENDING', 'APPROVED', 'INSIDE', 'EXITED', 'REJECTED'].map(f => (
          <TouchableOpacity key={f} style={[s.chip, filter === f && s.chipActive]} onPress={() => setFilter(f)}>
            <Text style={[s.chipTxt, filter === f && s.chipTxtActive]}>
              {f === 'ALL' ? 'All' : f} {f === 'PENDING' && pending.length > 0 ? `(${pending.length})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={v => String(v.id)}
        renderItem={renderVisitor}
        contentContainerStyle={{ padding: 14, paddingBottom: 30, gap: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={<Empty message="No visitors found" icon="👤" />}
      />

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={() => { setForm({}); setModal(true); }}>
        <Text style={{ color: '#fff', fontSize: 22, lineHeight: 22 }}>+</Text>
      </TouchableOpacity>

      {/* LOG VISITOR modal */}
      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: Colors.white }} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Log New Visitor</Text>
          {[
            { label: 'Visitor Name *', key: 'visitor_name', placeholder: 'Full name' },
            { label: 'Mobile', key: 'visitor_mobile', placeholder: '9876543210', keyType: 'phone-pad' },
            { label: 'Vehicle Number', key: 'vehicle_number', placeholder: 'MH 12 AB 1234' },
            { label: 'Purpose', key: 'purpose', placeholder: 'Reason for visit' },
          ].map((f: any) => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.mLabel}>{f.label}</Text>
              <TextInput style={s.mInput} placeholder={f.placeholder} keyboardType={f.keyType ?? 'default'} value={form[f.key] ?? ''} onChangeText={v => setForm({ ...form, [f.key]: v })} placeholderTextColor={Colors.text3} />
            </View>
          ))}

          <Text style={s.mLabel}>Visit Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {['GUEST', 'DELIVERY', 'VENDOR', 'CAB', 'STAFF'].map(vt => (
              <TouchableOpacity key={vt} style={[s.chip, (form.visit_type ?? 'GUEST') === vt && s.chipActive]} onPress={() => setForm({ ...form, visit_type: vt })}>
                <Text style={[s.chipTxt, (form.visit_type ?? 'GUEST') === vt && s.chipTxtActive]}>{vt}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {(role === 'GUARD' || role === 'SOCIETY_ADMIN') && flats.length > 0 && (
            <>
              <Text style={s.mLabel}>Visiting Flat *</Text>
              <ScrollView style={{ maxHeight: 120, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, marginBottom: 14 }}>
                {flats.map(f => (
                  <TouchableOpacity key={f.id} style={{ padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: form.flat_id === f.id ? Colors.blueLt : Colors.white }} onPress={() => setForm({ ...form, flat_id: f.id })}>
                    <Text style={{ fontSize: 13, color: form.flat_id === f.id ? Colors.admin : Colors.text }}>{f.flat_number} {f.wing_name ? `(${f.wing_name})` : ''}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          <Btn label={saving ? 'Logging...' : '📝 Log Visitor'} onPress={logVisitor} variant="primary" full disabled={saving} style={{ marginTop: 6 }} />
          <Btn label="Cancel" onPress={() => setModal(false)} full style={{ marginTop: 8 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  chipRow:      { maxHeight: 50, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  chip:         { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  chipActive:   { backgroundColor: Colors.blue, borderColor: Colors.blue },
  chipTxt:      { fontSize: 11, fontWeight: '600', color: Colors.text2 },
  chipTxtActive:{ color: '#fff' },
  card:         { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  cardUrgent:   { borderLeftWidth: 3, borderLeftColor: Colors.amber },
  avatar:       { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.blueLt, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarTxt:    { color: Colors.admin, fontWeight: '800', fontSize: 16 },
  name:         { fontSize: 14, fontWeight: '700', color: Colors.text },
  sub:          { fontSize: 12, color: Colors.text2, marginTop: 2 },
  sub2:         { fontSize: 11, color: Colors.text3 },
  time:         { fontSize: 10, color: Colors.text3, marginTop: 2 },
  fab:          { position: 'absolute', right: 20, bottom: 24, width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.blue, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  mTitle:       { fontSize: 18, fontWeight: '800', marginBottom: 18, color: Colors.text },
  mLabel:       { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  mInput:       { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
});
