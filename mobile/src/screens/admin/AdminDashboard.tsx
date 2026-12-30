import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { api, rupees, timeAgo } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Card, CardTitle, StatCard, StatusBadge, Avatar, Loading, Empty, Row } from '../../components/UI';
import { DashboardStats, VisitorLog, Feedback, Announcement } from '../../types';

export default function AdminDashboard({ navigation }: any) {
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
  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) return <Loading color={Colors.admin} />;
  if (!stats)  return <Empty message="Could not load dashboard" icon="⚠️" />;

  const maxC = Math.max(...(stats.monthly_chart ?? []).map(m => m.collected), 1);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.admin} />}>
      {/* Stat grid */}
      <View style={s.row2}><StatCard label="Total Flats" value={stats.total_flats ?? 0} sub={`${stats.occupied} occupied`} color={Colors.admin} /></View>
      <View style={s.row3}>
        <StatCard label="Collected" value={rupees(stats.collected ?? 0)} sub={`${stats.pending_bills} pending`} color={Colors.green} />
        <StatCard label="Complaints" value={stats.open_complaints ?? 0} sub="open" color={Colors.red} />
        <StatCard label="Visitors" value={stats.visitors_today ?? 0} sub={`${stats.pending_visitors} pending`} color={Colors.amber} />
      </View>

      {/* Bar chart */}
      <Card>
        <CardTitle>Collection — 6 months</CardTitle>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 80, gap: 6 }}>
          {(stats.monthly_chart ?? []).map((m, i) => {
            const h = Math.max(4, Math.round((m.collected / maxC) * 65));
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                <View style={{ width: '100%', height: h, backgroundColor: Colors.admin, borderRadius: 3 }} />
                <Text style={{ fontSize: 9, color: Colors.text3 }}>{m.month}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      {/* Quick actions */}
      <Card>
        <CardTitle>Quick Actions</CardTitle>
        <View style={{ gap: 8 }}>
          {[
            { icon: '🏠', label: 'Manage Flats',       nav: 'Flats' },
            { icon: '📋', label: 'Maintenance Bills',   nav: 'Maintenance' },
            { icon: '👤', label: 'Visitor Management',  nav: 'Visitors' },
            { icon: '💬', label: 'Feedback & Complaints',nav:'Feedback' },
            { icon: '📢', label: 'Announcements',       nav: 'Announcements' },
            { icon: '🛡',  label: 'Guard Roster',        nav: 'Guards' },
            { icon: '🏦', label: 'Bank Account',         nav: 'Bank' },
          ].map(({ icon, label, nav }) => (
            <TouchableOpacity key={nav} style={s.quickBtn} onPress={() => navigation.navigate(nav)} activeOpacity={0.7}>
              <Text style={{ fontSize: 18 }}>{icon}</Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.text, flex: 1 }}>{label}</Text>
              <Text style={{ color: Colors.text3 }}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root:     { flex: 1, backgroundColor: Colors.bg },
  content:  { padding: 14, paddingBottom: 30 },
  row2:     { marginBottom: 8 },
  row3:     { flexDirection: 'row', gap: 8, marginBottom: 8 },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.bg, borderRadius: 8, padding: 12 },
});
