import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, Modal, TextInput, Alert, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Loading, Empty, Btn, Row } from '../../components/UI';
import { Announcement } from '../../types';

const CAT_COLOR: Record<string, string> = {
  NOTICE: Colors.amber, EVENT: Colors.green, EMERGENCY: Colors.red,
  GENERAL: Colors.blue, MAINTENANCE: Colors.gray,
};

export default function AnnouncementsScreen() {
  const { societyId, user } = useAuthStore();
  const isAdmin = user?.role === 'SOCIETY_ADMIN';
  const [items, setItems]       = useState<Announcement[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState<any>({ category: 'GENERAL', is_pinned: false });
  const [saving, setSaving]     = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get<Announcement[]>(`/announcements?society_id=${societyId}&page=1`);
      setItems(r.data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId]);

  useEffect(() => { load(); }, [load]);

  const post = async () => {
    if (!form.title?.trim()) { Alert.alert('Error', 'Title required'); return; }
    setSaving(true);
    try {
      await api.post('/announcements', { society_id: societyId, ...form });
      setModal(false); setForm({ category: 'GENERAL', is_pinned: false }); load();
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const del = (id: number) => {
    Alert.alert('Delete', 'Delete this announcement?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await api.delete(`/announcements/${id}`); load(); }
        catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const renderItem = ({ item: a }: { item: Announcement }) => {
    const cc = CAT_COLOR[a.category] ?? Colors.blue;
    return (
      <View style={[s.card, a.is_pinned ? s.pinned : null]}>
        <Row style={{ marginBottom: 8 }}>
          <View style={[s.catBadge, { backgroundColor: cc + '22' }]}>
            <Text style={[s.catTxt, { color: cc }]}>{a.category}</Text>
          </View>
          {a.is_pinned ? <Text style={s.pinIcon}>📌</Text> : null}
          <Text style={s.date}>{a.created_at?.slice(0, 10)}</Text>
          {isAdmin && (
            <TouchableOpacity onPress={() => del(a.id)} style={s.delBtn}>
              <Text style={{ color: Colors.red, fontSize: 12, fontWeight: '600' }}>Delete</Text>
            </TouchableOpacity>
          )}
        </Row>
        <Text style={s.title}>{a.title}</Text>
        {a.content ? <Text style={s.content}>{a.content}</Text> : null}
        <Text style={s.by}>By: {a.published_by_name ?? 'Admin'}</Text>
      </View>
    );
  };

  if (loading) return <Loading />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <FlatList
        data={items}
        keyExtractor={a => String(a.id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 14, paddingBottom: 90, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={<Empty message="No announcements yet" icon="📢" />}
      />

      {isAdmin && (
        <TouchableOpacity style={s.fab} onPress={() => { setForm({ category: 'GENERAL', is_pinned: false }); setModal(true); }}>
          <Text style={{ color: '#fff', fontSize: 22 }}>+</Text>
        </TouchableOpacity>
      )}

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: Colors.white }} contentContainerStyle={{ padding: 22 }}>
          <Text style={s.mTitle}>Post Announcement</Text>

          <Text style={s.mLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {['GENERAL','NOTICE','EVENT','EMERGENCY','MAINTENANCE'].map(c => (
              <TouchableOpacity key={c}
                style={[s.chip, form.category === c && s.chipA]}
                onPress={() => setForm({ ...form, category: c })}>
                <Text style={[s.chipT, form.category === c && s.chipTA]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={s.mLabel}>Title *</Text>
          <TextInput style={[s.mInput, { marginBottom: 12 }]} placeholder="Announcement title" value={form.title ?? ''} onChangeText={v => setForm({ ...form, title: v })} placeholderTextColor={Colors.text3} />

          <Text style={s.mLabel}>Content</Text>
          <TextInput style={[s.mInput, { height: 100, textAlignVertical: 'top', marginBottom: 14 }]} placeholder="Details..." multiline value={form.content ?? ''} onChangeText={v => setForm({ ...form, content: v })} placeholderTextColor={Colors.text3} />

          <TouchableOpacity onPress={() => setForm({ ...form, is_pinned: !form.is_pinned })} style={[s.chip, form.is_pinned && s.chipA, { alignSelf: 'flex-start', marginBottom: 18 }]}>
            <Text style={[s.chipT, form.is_pinned && s.chipTA]}>📌 {form.is_pinned ? 'Pinned' : 'Pin to top'}</Text>
          </TouchableOpacity>

          <Btn label={saving ? 'Posting...' : 'Post Announcement'} onPress={post} variant="primary" full disabled={saving} />
          <Btn label="Cancel" onPress={() => setModal(false)} full style={{ marginTop: 8 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  card:    { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 16 },
  pinned:  { borderLeftWidth: 3, borderLeftColor: Colors.amber },
  catBadge:{ borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  catTxt:  { fontSize: 10, fontWeight: '700' },
  pinIcon: { marginLeft: 6, fontSize: 13 },
  date:    { flex: 1, textAlign: 'right', fontSize: 11, color: Colors.text3 },
  delBtn:  { marginLeft: 10 },
  title:   { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  content: { fontSize: 13, color: Colors.text2, lineHeight: 20, marginBottom: 8 },
  by:      { fontSize: 11, color: Colors.text3 },
  fab:     { position: 'absolute', right: 20, bottom: 24, width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.blue, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  mTitle:  { fontSize: 18, fontWeight: '800', marginBottom: 18, color: Colors.text },
  mLabel:  { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  mInput:  { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
  chip:    { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: Colors.border },
  chipA:   { backgroundColor: Colors.blue, borderColor: Colors.blue },
  chipT:   { fontSize: 11, fontWeight: '600', color: Colors.text2 },
  chipTA:  { color: '#fff' },
});
