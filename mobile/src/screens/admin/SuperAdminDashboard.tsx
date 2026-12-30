import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, RefreshControl, TouchableOpacity,
  Alert, StyleSheet, FlatList, Modal,
} from 'react-native';
import { api, rupees } from '../../api/client';
import { Colors, Card, CardTitle, StatCard, StatusBadge, Avatar, Loading, Empty, Btn, Row, Divider } from '../../components/UI';

interface PlatformStats {
  total_users: number;
  total_societies: number;
  total_flats: number;
  total_payments: number;
  total_visitors: number;
  open_complaints: number;
  users_by_role: Record<string, number>;
  societies: any[];
}

export default function SuperAdminDashboard({ navigation }: any) {
  const [stats, setStats]     = useState<PlatformStats | null>(null);
  const [users, setUsers]     = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab]         = useState<'overview' | 'users' | 'societies'>('overview');
  const [userLoading, setUserLoading] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const r = await api.get<PlatformStats>('/superadmin/stats');
      setStats(r.data);
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  const loadUsers = useCallback(async () => {
    setUserLoading(true);
    try {
      const r = await api.get<any[]>('/superadmin/users?page=1');
      setUsers(r.data);
    } catch { } finally { setUserLoading(false); }
  }, []);

  useEffect(() => {
    loadStats();
    loadUsers();
  }, []);

  const onRefresh = () => { setRefreshing(true); loadStats(); loadUsers(); };

  const changeRole = (uid: number, currentRole: string) => {
    const roles = ['SUPER_ADMIN', 'SOCIETY_ADMIN', 'OWNER', 'TENANT', 'GUARD'];
    Alert.alert('Change Role', `Current: ${currentRole}`, [
      ...roles.filter(r => r !== currentRole).map(role => ({
        text: role.replace('_', ' '),
        onPress: async () => {
          try {
            await api.put(`/superadmin/users/${uid}/role`, { role });
            Alert.alert('Done', `Role changed to ${role}`);
            loadUsers();
          } catch (e: any) { Alert.alert('Error', e.message); }
        },
      })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const toggleUser = async (uid: number, isActive: number) => {
    Alert.alert(isActive ? 'Disable User' : 'Enable User', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: isActive ? 'destructive' : 'default', onPress: async () => {
        try { await api.put(`/superadmin/users/${uid}/toggle`, {}); loadUsers(); }
        catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const toggleSociety = async (sid: number, isActive: number) => {
    Alert.alert(isActive ? 'Disable Society' : 'Enable Society', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: isActive ? 'destructive' : 'default', onPress: async () => {
        try { await api.put(`/superadmin/societies/${sid}/toggle`, {}); loadStats(); }
        catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  if (loading) return <Loading color="#880E4F" />;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* Tab selector */}
      <View style={s.tabRow}>
        {(['overview', 'users', 'societies'] as const).map(t => (
          <TouchableOpacity key={t} style={[s.tabBtn, tab === t && s.tabBtnA]} onPress={() => setTab(t)}>
            <Text style={[s.tabTxt, tab === t && s.tabTxtA]}>
              {t === 'overview' ? '🌐 Platform' : t === 'users' ? '👥 Users' : '🏘 Societies'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#880E4F" />}
      >
        {/* OVERVIEW TAB */}
        {tab === 'overview' && stats && (
          <>
            {/* Stat grid */}
            <Row style={{ gap: 10, marginBottom: 10 }}>
              <StatCard label="Total Users" value={stats.total_users} color="#880E4F" />
              <StatCard label="Societies" value={stats.total_societies} color={Colors.blue} />
            </Row>
            <Row style={{ gap: 10, marginBottom: 10 }}>
              <StatCard label="Revenue" value={rupees(stats.total_payments)} color={Colors.green} />
              <StatCard label="Open Issues" value={stats.open_complaints} color={Colors.red} />
            </Row>
            <Row style={{ gap: 10, marginBottom: 14 }}>
              <StatCard label="Total Flats" value={stats.total_flats} color={Colors.amber} />
              <StatCard label="Visitors" value={stats.total_visitors} color={Colors.gray} />
            </Row>

            {/* Users by role */}
            <Card>
              <CardTitle>Users by Role</CardTitle>
              {Object.entries(stats.users_by_role).map(([role, count]) => (
                <Row key={role} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                  <StatusBadge status={role} style={{ marginRight: 10 }} />
                  <Text style={{ flex: 1, fontSize: 13, color: Colors.text }}>{role.replace('_', ' ')}</Text>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: Colors.text }}>{count}</Text>
                </Row>
              ))}
            </Card>

            {/* Quick nav */}
            <Card>
              <CardTitle>Admin Actions</CardTitle>
              {[
                { icon: '📋', label: 'Maintenance Bills', screen: 'Maintenance' },
                { icon: '👤', label: 'Visitor Logs', screen: 'Visitors' },
                { icon: '💬', label: 'All Feedback', screen: 'Feedback' },
                { icon: '📢', label: 'Announcements', screen: 'Announcements' },
                { icon: '🛡', label: 'Guard Roster', screen: 'Guards' },
                { icon: '🏦', label: 'Bank Account', screen: 'Bank' },
              ].map(({ icon, label, screen }) => (
                <TouchableOpacity key={screen} style={s.navBtn} onPress={() => navigation.navigate(screen)}>
                  <Text style={{ fontSize: 20 }}>{icon}</Text>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: Colors.text, marginLeft: 12 }}>{label}</Text>
                  <Text style={{ color: Colors.text3, fontSize: 18 }}>›</Text>
                </TouchableOpacity>
              ))}
            </Card>
          </>
        )}

        {/* USERS TAB */}
        {tab === 'users' && (
          <>
            {userLoading
              ? <Loading />
              : users.map(u => (
                <View key={u.id} style={s.userCard}>
                  <Row style={{ marginBottom: 8 }}>
                    <Avatar name={u.name} size={38} bg="#880E4F" style={{ marginRight: 10 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.userName}>{u.name ?? '—'}</Text>
                      <Text style={s.userMobile}>{u.mobile}</Text>
                      {u.society_name && <Text style={s.userSoc}>🏘 {u.society_name}</Text>}
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <StatusBadge status={u.role} />
                      <StatusBadge status={u.is_active ? 'APPROVED' : 'REJECTED'} />
                    </View>
                  </Row>
                  <Row style={{ gap: 8 }}>
                    <Btn label="Change Role" onPress={() => changeRole(u.id, u.role)} size="sm" style={{ flex: 1 }} />
                    <Btn label={u.is_active ? 'Disable' : 'Enable'} onPress={() => toggleUser(u.id, u.is_active)}
                      variant={u.is_active ? 'danger' : 'success'} size="sm" style={{ flex: 1 }} />
                  </Row>
                </View>
              ))
            }
          </>
        )}

        {/* SOCIETIES TAB */}
        {tab === 'societies' && stats && (
          <>
            {stats.societies.map(soc => (
              <View key={soc.id} style={s.socCard}>
                <Row style={{ marginBottom: 8 }}>
                  <View style={[s.socIcon, { backgroundColor: soc.is_active ? '#880E4F' : Colors.gray }]}>
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>{soc.name.slice(0, 3).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.socName}>{soc.name}</Text>
                    <Text style={s.socSub}>{soc.city ?? '—'} · {soc.active_flats} flats</Text>
                    <Text style={[s.socRev, { color: Colors.green }]}>Revenue: {rupees(soc.revenue ?? 0)}</Text>
                  </View>
                  <StatusBadge status={soc.is_active ? 'APPROVED' : 'REJECTED'} />
                </Row>
                <Btn
                  label={soc.is_active ? 'Disable Society' : 'Enable Society'}
                  onPress={() => toggleSociety(soc.id, soc.is_active)}
                  variant={soc.is_active ? 'danger' : 'success'}
                  size="sm" full
                />
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  tabRow:   { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabBtn:   { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnA:  { borderBottomColor: '#880E4F' },
  tabTxt:   { fontSize: 11, fontWeight: '600', color: Colors.text3 },
  tabTxtA:  { color: '#880E4F' },
  navBtn:   { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: Colors.bg, borderRadius: 8, marginBottom: 6 },
  userCard: { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14, marginBottom: 8 },
  userName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  userMobile:{ fontSize: 11, color: Colors.text2, marginTop: 2, fontFamily: 'monospace' },
  userSoc:  { fontSize: 11, color: Colors.text3, marginTop: 2 },
  socCard:  { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 14, marginBottom: 8 },
  socIcon:  { width: 42, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  socName:  { fontSize: 14, fontWeight: '700', color: Colors.text },
  socSub:   { fontSize: 12, color: Colors.text2, marginTop: 2 },
  socRev:   { fontSize: 12, fontWeight: '600', marginTop: 2 },
});
