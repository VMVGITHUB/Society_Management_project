import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Modal, TextInput, Alert, StyleSheet, ScrollView } from 'react-native';
import { api, timeAgo } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, StatusBadge, Loading, Empty, Btn, Row } from '../../components/UI';
import { Feedback } from '../../types';

const CATEGORIES = ['WATER','ELECTRICITY','LIFT','CLEANLINESS','PARKING','SECURITY','NOISE','OTHER'];
const PRIORITIES = ['LOW','MEDIUM','HIGH','URGENT'];
const STATUSES   = ['OPEN','IN_PROGRESS','RESOLVED','CLOSED'];

export default function FeedbackScreen() {
  const { societyId, user } = useAuthStore();
  const isAdmin = user?.role === 'SOCIETY_ADMIN';
  const [items, setItems]       = useState<Feedback[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState<any>({ category: 'WATER', priority: 'MEDIUM' });
  const [saving, setSaving]     = useState(false);

  const load = useCallback(async () => {
    try {
      const url = isAdmin ? `/feedback?society_id=${societyId}&page=1` : `/feedback?page=1`;
      const r = await api.get<Feedback[]>(url);
      setItems(r.data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId, isAdmin]);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    if (!form.title?.trim()) { Alert.alert('Error', 'Title required'); return; }
    setSaving(true);
    try {
      await api.post('/feedback', { society_id: societyId, ...form });
      Alert.alert('Submitted', 'Your complaint has been submitted!');
      setModal(false); setForm({ category: 'WATER', priority: 'MEDIUM' }); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const updateStatus = async (id: number, status: string) => {
    try { await api.put(`/feedback/${id}`, { status }); load(); }
    catch (e: any) { Alert.alert('Error', e.message); }
  };

  const renderItem = ({ item: f }: { item: Feedback }) => {
    const priColor = { HIGH: Colors.red, URGENT: Colors.red, MEDIUM: Colors.amber, LOW: Colors.green }[f.priority] ?? Colors.gray;
    return (
      <View style={s.card}>
        <Row style={{ marginBottom: 6 }}>
          <View style={[s.priBadge, { backgroundColor: priColor + '22' }]}><Text style={[s.priTxt, { color: priColor }]}>{f.priority}</Text></View>
          <Text style={s.cat}>{f.category}</Text>
          <View style={{ flex: 1 }} />
          <StatusBadge status={f.status} />
        </Row>
        <Text style={s.title}>{f.title}</Text>
        {f.description ? <Text style={s.desc} numberOfLines={2}>{f.description}</Text> : null}
        <Row style={{ marginTop: 8, justifyContent: 'space-between' }}>
          <Text style={s.meta}>{isAdmin ? f.submitted_by_name ?? f.flat_number : ''} · {timeAgo(f.created_at)}</Text>
          {isAdmin && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {STATUSES.map(st => (
                <TouchableOpacity key={st} onPress={() => updateStatus(f.id, st)} style={[s.stBtn, f.status === st && s.stBtnActive]}>
                  <Text style={[s.stTxt, f.status === st && s.stTxtActive]}>{st === 'IN_PROGRESS' ? 'In Prog' : st}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </Row>
      </View>
    );
  };

  if (loading) return <Loading />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <FlatList
        data={items}
        keyExtractor={f => String(f.id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 14, paddingBottom: 90, gap: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={<Empty message="No complaints yet" icon="💬" />}
      />

      <TouchableOpacity style={s.fab} onPress={() => { setForm({ category: 'WATER', priority: 'MEDIUM' }); setModal(true); }}>
        <Text style={{ color: '#fff', fontSize: 22 }}>+</Text>
      </TouchableOpacity>

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: Colors.white }} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>New Complaint</Text>

          <Text style={s.mLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {CATEGORIES.map(c => (
              <TouchableOpacity key={c} style={[s.chip, form.category === c && s.chipA]} onPress={() => setForm({ ...form, category: c })}>
                <Text style={[s.chipT, form.category === c && s.chipTA]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={s.mLabel}>Title *</Text>
          <TextInput style={[s.mInput, { marginBottom: 12 }]} placeholder="Brief description" value={form.title ?? ''} onChangeText={v => setForm({ ...form, title: v })} placeholderTextColor={Colors.text3} />

          <Text style={s.mLabel}>Details</Text>
          <TextInput style={[s.mInput, { height: 80, textAlignVertical: 'top', marginBottom: 12 }]} placeholder="More details..." multiline value={form.description ?? ''} onChangeText={v => setForm({ ...form, description: v })} placeholderTextColor={Colors.text3} />

          <Text style={s.mLabel}>Priority</Text>
          <Row style={{ gap: 8, marginBottom: 18 }}>
            {PRIORITIES.map(p => (
              <TouchableOpacity key={p} style={[s.chip, form.priority === p && s.chipA, { flex: 1 }]} onPress={() => setForm({ ...form, priority: p })}>
                <Text style={[s.chipT, form.priority === p && s.chipTA, { textAlign: 'center' }]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </Row>

          <Btn label={saving ? 'Submitting...' : 'Submit Complaint'} onPress={submit} variant="primary" full disabled={saving} />
          <Btn label="Cancel" onPress={() => setModal(false)} full style={{ marginTop: 8 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  card:     { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  priBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  priTxt:   { fontSize: 10, fontWeight: '700' },
  cat:      { fontSize: 11, color: Colors.text3, marginLeft: 8 },
  title:    { fontSize: 14, fontWeight: '700', color: Colors.text, marginTop: 4 },
  desc:     { fontSize: 12, color: Colors.text2, marginTop: 4, lineHeight: 18 },
  meta:     { fontSize: 11, color: Colors.text3 },
  stBtn:    { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: Colors.border },
  stBtnActive:{ backgroundColor: Colors.blue, borderColor: Colors.blue },
  stTxt:    { fontSize: 10, color: Colors.text2, fontWeight: '600' },
  stTxtActive:{ color: '#fff' },
  fab:      { position: 'absolute', right: 20, bottom: 24, width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.blue, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  mTitle:   { fontSize: 18, fontWeight: '800', marginBottom: 18, color: Colors.text },
  mLabel:   { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  mInput:   { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
  chip:     { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: Colors.border },
  chipA:    { backgroundColor: Colors.blue, borderColor: Colors.blue },
  chipT:    { fontSize: 11, fontWeight: '600', color: Colors.text2 },
  chipTA:   { color: '#fff' },
});
