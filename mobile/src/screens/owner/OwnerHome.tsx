import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { api, rupees, timeAgo } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Card, CardTitle, StatCard, StatusBadge, Avatar, Loading, Empty, Btn, Row, roleColor } from '../../components/UI';
import { DashboardStats } from '../../types';

export default function OwnerHome({ navigation }: any) {
  const { user, societyId } = useAuthStore();
  const accent = roleColor(user?.role);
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
  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) return <Loading color={accent} />;
  if (!stats || !stats.flat) return <Empty message="No flat assigned yet.\nContact your society admin." icon="🏠" />;

  const { flat, bills = [], pending_bills = 0, visitors_today = [], pending_visitors = 0 } = stats;

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent} />}>

      {/* Flat card */}
      <View style={[s.flatHero, { borderTopColor: accent }]}>
        <Row style={{ marginBottom: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroSub}>My Flat</Text>
            <Text style={[s.heroNum, { color: accent }]}>{flat.flat_number}</Text>
            <Text style={s.heroDetail}>{flat.flat_type} · Wing {flat.wing_name} · Floor {flat.floor}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <StatusBadge status={flat.status} />
            <Text style={[s.maint, { color: accent }]}>{rupees(flat.monthly_maintenance)}<Text style={s.maintSub}>/mo</Text></Text>
          </View>
        </Row>
      </View>

      {/* Stats row */}
      <Row style={{ gap: 10, marginBottom: 10 }}>
        <StatCard label="Pending Bills" value={pending_bills} color={pending_bills > 0 ? Colors.amber : Colors.green} />
        <StatCard label="Visitors Today" value={Array.isArray(visitors_today) ? visitors_today.length : 0}
          sub={pending_visitors > 0 ? `${pending_visitors} pending` : 'all clear'} color={Colors.blue} />
      </Row>

      {/* Quick actions */}
      <Card>
        <CardTitle>Quick Actions</CardTitle>
        <Row style={{ gap: 8, flexWrap: 'wrap' }}>
          {[
            { icon: '💳', label: 'Pay Maintenance', nav: 'Payment', accent: true },
            { icon: '👤', label: 'Visitors', nav: 'Visitors', badge: pending_visitors },
            { icon: '💬', label: 'Complaints', nav: 'Feedback' },
            { icon: '📢', label: 'Notices', nav: 'Announcements' },
          ].map(({ icon, label, nav, accent: isAccent, badge }) => (
            <TouchableOpacity key={nav}
              style={[s.qBtn, isAccent && { backgroundColor: accent, borderColor: accent }]}
              onPress={() => navigation.navigate(nav)}>
              <Text style={{ fontSize: 20, marginBottom: 4 }}>{icon}</Text>
              <Text style={[s.qBtnTxt, isAccent && { color: '#fff' }]}>{label}</Text>
              {badge ? <View style={s.qBadge}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>{badge}</Text></View> : null}
            </TouchableOpacity>
          ))}
        </Row>
      </Card>

      {/* Recent bills */}
      {bills.length > 0 && (
        <Card>
          <CardTitle>Recent Bills
            {pending_bills > 0 && <TouchableOpacity onPress={() => navigation.navigate('Payment')}><Text style={{ fontSize: 12, color: accent, fontWeight: '600' }}>Pay Now →</Text></TouchableOpacity>}
          </CardTitle>
          {bills.slice(0, 4).map(b => (
            <Row key={b.id} style={s.billRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.billMonth}>{b.bill_month?.slice(0, 7)}</Text>
                <Text style={s.billDue}>Due: {b.due_date?.slice(0, 10)}</Text>
              </View>
              <Text style={[s.billAmt, { color: b.status === 'PAID' ? Colors.green : Colors.amber }]}>{rupees(b.total_amount)}</Text>
              <StatusBadge status={b.status} style={{ marginLeft: 8 }} />
            </Row>
          ))}
        </Card>
      )}

      {/* Today's visitors */}
      {Array.isArray(visitors_today) && visitors_today.length > 0 && (
        <Card>
          <CardTitle>Today's Visitors</CardTitle>
          {visitors_today.slice(0, 4).map((v: any) => (
            <Row key={v.id} style={s.visRow}>
              <Avatar name={v.visitor_name} size={32} bg={Colors.blueLt} style={{ marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={s.visName}>{v.visitor_name}</Text>
                <Text style={s.visSub}>{v.visit_type} · {timeAgo(v.created_at)}</Text>
              </View>
              <StatusBadge status={v.status} />
            </Row>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root:     { flex: 1, backgroundColor: Colors.bg },
  content:  { padding: 14, paddingBottom: 30 },
  flatHero: { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, borderTopWidth: 4, padding: 16, marginBottom: 10 },
  heroSub:  { fontSize: 11, color: Colors.text3, marginBottom: 2, fontWeight: '600', textTransform: 'uppercase' },
  heroNum:  { fontSize: 32, fontWeight: '900', marginBottom: 2 },
  heroDetail:{ fontSize: 12, color: Colors.text2 },
  maint:    { fontSize: 20, fontWeight: '800', marginTop: 8 },
  maintSub: { fontSize: 12, fontWeight: '400', color: Colors.text3 },
  qBtn:     { flex: 1, minWidth: '44%', backgroundColor: Colors.white, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 12, alignItems: 'center', position: 'relative' },
  qBtnTxt:  { fontSize: 11, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  qBadge:   { position: 'absolute', top: 6, right: 6, backgroundColor: Colors.red, borderRadius: 8, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  billRow:  { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: Colors.border },
  billMonth:{ fontSize: 13, fontWeight: '600', color: Colors.text },
  billDue:  { fontSize: 11, color: Colors.text3, marginTop: 1 },
  billAmt:  { fontSize: 13, fontWeight: '700' },
  visRow:   { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  visName:  { fontSize: 13, fontWeight: '600', color: Colors.text },
  visSub:   { fontSize: 11, color: Colors.text3, marginTop: 1 },
});
