import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TextInput, RefreshControl, TouchableOpacity,
  Modal, Alert, StyleSheet, FlatList, ActivityIndicator,
} from 'react-native';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, StatusBadge, Avatar, Loading, Empty, Btn, Card, CardTitle, Divider, Row } from '../../components/UI';
import { Flat } from '../../types';

export default function FlatsScreen() {
  const { societyId } = useAuthStore();
  const [flats, setFlats]       = useState<Flat[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]     = useState('');
  const [modal, setModal]       = useState<null | 'add' | 'owner' | 'tenant' | 'detail'>(null);
  const [selected, setSelected] = useState<Flat | null>(null);
  const [form, setForm]         = useState<any>({});
  const [saving, setSaving]     = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get<Flat[]>(`/flats?society_id=${societyId}&page=1`);
      setFlats(r.data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId]);

  useEffect(() => { load(); }, [load]);

  const filtered = flats.filter(f =>
    f.flat_number.toLowerCase().includes(search.toLowerCase()) ||
    (f.owner_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (f.tenant_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const addFlat = async () => {
    if (!form.flat_number?.trim()) { Alert.alert('Error', 'Flat number is required'); return; }
    setSaving(true);
    try {
      await api.post('/flats', { society_id: societyId, ...form, monthly_maintenance: +form.monthly_maintenance || 3500 });
      Alert.alert('Success', 'Flat added!'); setModal(null); setForm({}); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const addOwner = async () => {
    const mobile = form.mobile?.replace(/\D/g, '');
    if (!mobile || mobile.length < 10) { Alert.alert('Error', 'Valid mobile required'); return; }
    setSaving(true);
    try {
      await api.post('/owners', { flat_id: selected?.id, mobile, name: form.name, email: form.email });
      Alert.alert('Success', 'Owner added!'); setModal(null); setForm({}); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const addTenant = async () => {
    const mobile = form.mobile?.replace(/\D/g, '');
    if (!mobile || mobile.length < 10) { Alert.alert('Error', 'Valid mobile required'); return; }
    setSaving(true);
    try {
      await api.post('/tenants', { flat_id: selected?.id, mobile, name: form.name, lease_start: form.lease_start, lease_end: form.lease_end, monthly_rent: +form.monthly_rent || 0 });
      Alert.alert('Success', 'Tenant added!'); setModal(null); setForm({}); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const renderFlat = ({ item: f }: { item: Flat }) => (
    <TouchableOpacity
      style={s.flatCard}
      onPress={() => { setSelected(f); setModal('detail'); }}
      activeOpacity={0.8}
    >
      <View style={s.flatNum}>
        <Text style={s.flatNumTxt}>{f.flat_number}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Row style={{ marginBottom: 4, flexWrap: 'wrap', gap: 4 }}>
          <Text style={s.flatType}>{f.flat_type ?? '—'}</Text>
          <StatusBadge status={f.status} />
        </Row>
        <Text style={s.flatSub}>{f.owner_name ? '👤 ' + f.owner_name : '—'}</Text>
        {f.tenant_name && <Text style={s.flatSub}>🏠 Tenant: {f.tenant_name}</Text>}
      </View>
      <Text style={s.flatAmt}>₹{(f.monthly_maintenance ?? 0).toLocaleString('en-IN')}</Text>
    </TouchableOpacity>
  );

  if (loading) return <Loading color={Colors.admin} />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View style={s.header}>
        <TextInput style={s.search} placeholder="Search flats, owners..." value={search} onChangeText={setSearch} placeholderTextColor={Colors.text3} />
        <Btn label="+ Add" onPress={() => { setForm({}); setModal('add'); }} variant="primary" size="sm" />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={f => String(f.id)}
        renderItem={renderFlat}
        contentContainerStyle={{ padding: 14, paddingBottom: 30, gap: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.admin} />}
        ListEmptyComponent={<Empty message="No flats found" icon="🏠" />}
      />

      {/* ADD FLAT modal */}
      <Modal visible={modal === 'add'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(null)}>
        <ScrollView style={s.modal} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Add New Flat</Text>
          {[
            { label: 'Flat Number *', key: 'flat_number', placeholder: 'A-501' },
            { label: 'Flat Type', key: 'flat_type', placeholder: '2BHK' },
            { label: 'Floor', key: 'floor', placeholder: '5', numeric: true },
            { label: 'Area (sqft)', key: 'area_sqft', placeholder: '850', numeric: true },
            { label: 'Monthly Maintenance (₹)', key: 'monthly_maintenance', placeholder: '3500', numeric: true },
          ].map(f => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.mLabel}>{f.label}</Text>
              <TextInput style={s.mInput} placeholder={f.placeholder} keyboardType={f.numeric ? 'numeric' : 'default'} value={form[f.key] ?? ''} onChangeText={v => setForm({ ...form, [f.key]: v })} />
            </View>
          ))}
          <Btn label={saving ? 'Adding...' : 'Add Flat'} onPress={addFlat} variant="primary" full disabled={saving} style={{ marginTop: 8 }} />
          <Btn label="Cancel" onPress={() => setModal(null)} style={{ marginTop: 8 }} full />
        </ScrollView>
      </Modal>

      {/* DETAIL modal */}
      <Modal visible={modal === 'detail'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(null)}>
        <ScrollView style={s.modal} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Flat {selected?.flat_number}</Text>
          <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            <StatusBadge status={selected?.status ?? ''} />
            <Text style={{ fontSize: 13, color: Colors.text2 }}>{selected?.flat_type} · Floor {selected?.floor} · {selected?.area_sqft} sqft</Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.admin }}>₹{selected?.monthly_maintenance?.toLocaleString('en-IN')}/mo</Text>
          </Row>
          <Btn label="➕ Add Owner" onPress={() => { setForm({}); setModal('owner'); }} variant="success" full style={{ marginBottom: 8 }} />
          <Btn label="➕ Add Tenant" onPress={() => { setForm({}); setModal('tenant'); }} variant="warning" full style={{ marginBottom: 8 }} />
          <Btn label="Close" onPress={() => setModal(null)} full />
        </ScrollView>
      </Modal>

      {/* ADD OWNER modal */}
      <Modal visible={modal === 'owner'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(null)}>
        <ScrollView style={s.modal} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Add Owner — Flat {selected?.flat_number}</Text>
          {[
            { label: 'Mobile *', key: 'mobile', placeholder: '9876543210', keyType: 'phone-pad' },
            { label: 'Full Name', key: 'name', placeholder: "Owner's name" },
            { label: 'Email', key: 'email', placeholder: 'email@example.com', keyType: 'email-address' },
          ].map((f: any) => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.mLabel}>{f.label}</Text>
              <TextInput style={s.mInput} placeholder={f.placeholder} keyboardType={f.keyType ?? 'default'} value={form[f.key] ?? ''} onChangeText={v => setForm({ ...form, [f.key]: v })} />
            </View>
          ))}
          <Btn label={saving ? 'Adding...' : 'Add Owner'} onPress={addOwner} variant="primary" full disabled={saving} style={{ marginTop: 8 }} />
          <Btn label="Cancel" onPress={() => setModal(null)} style={{ marginTop: 8 }} full />
        </ScrollView>
      </Modal>

      {/* ADD TENANT modal */}
      <Modal visible={modal === 'tenant'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(null)}>
        <ScrollView style={s.modal} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Add Tenant — Flat {selected?.flat_number}</Text>
          {[
            { label: 'Mobile *', key: 'mobile', placeholder: '9876543210', keyType: 'phone-pad' },
            { label: 'Full Name', key: 'name', placeholder: "Tenant's name" },
            { label: 'Monthly Rent (₹)', key: 'monthly_rent', placeholder: '15000', keyType: 'numeric' },
            { label: 'Lease Start (YYYY-MM-DD)', key: 'lease_start', placeholder: '2025-01-01' },
            { label: 'Lease End (YYYY-MM-DD)', key: 'lease_end', placeholder: '2025-12-31' },
          ].map((f: any) => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={s.mLabel}>{f.label}</Text>
              <TextInput style={s.mInput} placeholder={f.placeholder} keyboardType={f.keyType ?? 'default'} value={form[f.key] ?? ''} onChangeText={v => setForm({ ...form, [f.key]: v })} />
            </View>
          ))}
          <Btn label={saving ? 'Adding...' : 'Add Tenant'} onPress={addTenant} variant="primary" full disabled={saving} style={{ marginTop: 8 }} />
          <Btn label="Cancel" onPress={() => setModal(null)} style={{ marginTop: 8 }} full />
        </ScrollView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  header:   { flexDirection: 'row', gap: 10, padding: 14, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, alignItems: 'center' },
  search:   { flex: 1, backgroundColor: Colors.bg, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: Colors.text },
  flatCard: { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  flatNum:  { width: 52, height: 52, borderRadius: 10, backgroundColor: Colors.blueLt, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  flatNumTxt:{ fontSize: 13, fontWeight: '800', color: Colors.admin },
  flatType: { fontSize: 11, color: Colors.text3 },
  flatSub:  { fontSize: 12, color: Colors.text2, marginTop: 2 },
  flatAmt:  { fontSize: 12, fontWeight: '700', color: Colors.admin },
  modal:    { flex: 1, backgroundColor: Colors.white },
  mTitle:   { fontSize: 18, fontWeight: '800', marginBottom: 18, color: Colors.text },
  mLabel:   { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 4 },
  mInput:   { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
});
