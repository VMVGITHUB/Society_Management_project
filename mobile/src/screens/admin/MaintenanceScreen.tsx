import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, Alert, StyleSheet, ScrollView } from 'react-native';
import { api, rupees } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, StatusBadge, Loading, Empty, Btn, Card, StatCard, Row } from '../../components/UI';
import { MaintenanceBill } from '../../types';

export default function MaintenanceScreen() {
  const { societyId, user } = useAuthStore();
  const isAdmin = user?.role === 'SOCIETY_ADMIN';
  const [bills, setBills]     = useState<MaintenanceBill[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const today = new Date();
      const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
      const r = await api.get<any>(`/maintenance/bills?society_id=${societyId}&month=${month}&page=1`);
      setBills(r.data.bills ?? r.data);
      setSummary(r.data.summary ?? {});
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [societyId]);

  useEffect(() => { load(); }, [load]);

  const genBills = async () => {
    try {
      const today = new Date();
      const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
      const r = await api.post('/maintenance/generate', { society_id: societyId, month });
      Alert.alert('Done', `Generated ${r.data.created} bills, skipped ${r.data.skipped}`);
      load();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const applyPenalties = async () => {
    Alert.alert('Apply Penalties', 'Apply 2% penalty to all overdue bills?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Apply', style: 'destructive', onPress: async () => {
        try {
          const r = await api.post('/maintenance/apply-penalties', { society_id: societyId });
          Alert.alert('Done', `Penalties applied to ${r.data.updated} bills`);
          load();
        } catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const markPaid = async (bid: number) => {
    try {
      await api.post(`/maintenance/bills/${bid}/pay`, {});
      Alert.alert('Success', 'Bill marked as paid');
      load();
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  const renderBill = ({ item: b }: { item: MaintenanceBill }) => (
    <View style={s.card}>
      <Row style={{ marginBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.flatNum}>{b.flat_number}</Text>
          <Text style={s.month}>{b.bill_month?.slice(0, 7)} · Due: {b.due_date?.slice(0, 10)}</Text>
        </View>
        <StatusBadge status={b.status} />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Text style={s.amtLabel}>Base</Text>
          <Text style={s.amt}>{rupees(b.base_amount)}</Text>
        </View>
        {b.penalty_amount > 0 && (
          <View>
            <Text style={s.amtLabel}>Penalty</Text>
            <Text style={[s.amt, { color: Colors.red }]}>{rupees(b.penalty_amount)}</Text>
          </View>
        )}
        <View>
          <Text style={s.amtLabel}>Total</Text>
          <Text style={[s.amt, { color: Colors.admin, fontSize: 16 }]}>{rupees(b.total_amount)}</Text>
        </View>
      </Row>
      {isAdmin && b.status !== 'PAID' && (
        <Btn label="Mark as Paid" onPress={() => markPaid(b.id)} variant="success" size="sm" style={{ marginTop: 10 }} />
      )}
    </View>
  );

  if (loading) return <Loading color={Colors.admin} />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      {isAdmin && (
        <Row style={{ padding: 14, gap: 10, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
          <Btn label="⚡ Generate Bills" onPress={genBills} variant="primary" size="sm" style={{ flex: 1 }} />
          <Btn label="⚠️ Penalties" onPress={applyPenalties} variant="danger" size="sm" style={{ flex: 1 }} />
        </Row>
      )}

      {Object.keys(summary).length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatCard label="Collected" value={rupees(summary.collected ?? 0)} color={Colors.green} />
            <StatCard label="Pending" value={rupees(summary.pending ?? 0)} color={Colors.amber} />
            <StatCard label="Overdue" value={rupees(summary.overdue ?? 0)} color={Colors.red} />
          </View>
        </ScrollView>
      )}

      <FlatList
        data={bills}
        keyExtractor={b => String(b.id)}
        renderItem={renderBill}
        contentContainerStyle={{ padding: 14, paddingBottom: 30, gap: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.admin} />}
        ListEmptyComponent={<Empty message="No bills this month.\nTap Generate Bills to create." icon="📋" />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card:      { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  flatNum:   { fontSize: 15, fontWeight: '800', color: Colors.text },
  month:     { fontSize: 11, color: Colors.text3, marginTop: 2 },
  amtLabel:  { fontSize: 10, color: Colors.text3, marginBottom: 2 },
  amt:       { fontSize: 14, fontWeight: '700', color: Colors.text },
});
