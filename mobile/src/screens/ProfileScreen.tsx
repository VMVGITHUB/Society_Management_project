import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Avatar, Btn, Card, CardTitle, Divider, Row, roleColor } from '../../components/UI';

const ROLE_LABEL: Record<string, string> = {
  SOCIETY_ADMIN: 'Society Admin',
  OWNER:         'Flat Owner',
  TENANT:        'Tenant',
  GUARD:         'Security Guard',
};

export default function ProfileScreen() {
  const { user, logout, refreshMe } = useAuthStore();
  const accent = roleColor(user?.role);
  const [name, setName]   = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.put('/auth/profile', { name, email });
      await refreshMe();
      Alert.alert('Saved', 'Profile updated!');
    } catch (e: any) { Alert.alert('Error', e.message); } finally { setSaving(false); }
  };

  const doLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* Profile hero */}
      <View style={[s.hero, { borderTopColor: accent }]}>
        <Avatar name={user?.name} size={60} bg={accent} style={{ marginBottom: 10 }} />
        <Text style={s.heroName}>{user?.name ?? 'User'}</Text>
        <Text style={s.heroMobile}>{user?.mobile}</Text>
        <View style={[s.roleBadge, { backgroundColor: accent + '22' }]}>
          <Text style={[s.roleText, { color: accent }]}>{ROLE_LABEL[user?.role ?? ''] ?? user?.role}</Text>
        </View>
        {user?.flat && (
          <Text style={s.flatDetail}>Flat {user.flat.flat_number} · {user.flat.wing_name} · Floor {user.flat.floor}</Text>
        )}
        {user?.guard_info && (
          <Text style={s.flatDetail}>Gate: {user.guard_info.gate_assigned ?? '—'} · Shift: {user.guard_info.shift}</Text>
        )}
      </View>

      {/* Society info */}
      {(user?.societies ?? []).length > 0 && (
        <Card>
          <CardTitle>My Society</CardTitle>
          {(user?.societies ?? []).map(s => (
            <Row key={s.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
              <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text }}>{s.name}</Text>
              <Text style={{ fontSize: 12, color: Colors.text3 }}>{s.role}</Text>
            </Row>
          ))}
        </Card>
      )}

      {/* Edit profile */}
      <Card>
        <CardTitle>Edit Profile</CardTitle>
        <Text style={s.label}>Full Name</Text>
        <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your full name" placeholderTextColor={Colors.text3} />
        <Text style={[s.label, { marginTop: 12 }]}>Email Address</Text>
        <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={Colors.text3} />
        <Btn label={saving ? 'Saving...' : 'Save Changes'} onPress={save} variant="primary" full disabled={saving}
          style={{ marginTop: 16, backgroundColor: accent, borderColor: accent }} />
      </Card>

      {/* App info */}
      <Card>
        <CardTitle>App Info</CardTitle>
        <Row style={{ paddingVertical: 8, justifyContent: 'space-between' }}>
          <Text style={{ color: Colors.text2, fontSize: 13 }}>Version</Text>
          <Text style={{ color: Colors.text3, fontSize: 13 }}>1.0.0</Text>
        </Row>
        <Row style={{ paddingVertical: 8, justifyContent: 'space-between' }}>
          <Text style={{ color: Colors.text2, fontSize: 13 }}>Build</Text>
          <Text style={{ color: Colors.text3, fontSize: 13 }}>Production</Text>
        </Row>
      </Card>

      {/* Logout */}
      <TouchableOpacity style={s.logoutBtn} onPress={doLogout} activeOpacity={0.8}>
        <Text style={s.logoutTxt}>🚪 Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hero:       { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, borderTopWidth: 4, padding: 20, alignItems: 'center', marginBottom: 12 },
  heroName:   { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  heroMobile: { fontSize: 14, color: Colors.text2, marginBottom: 8 },
  roleBadge:  { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 4, marginBottom: 8 },
  roleText:   { fontSize: 12, fontWeight: '700' },
  flatDetail: { fontSize: 12, color: Colors.text3 },
  label:      { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  input:      { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text },
  logoutBtn:  { backgroundColor: Colors.redLt, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 4, borderWidth: 1, borderColor: '#ffcdd2' },
  logoutTxt:  { color: Colors.red, fontWeight: '700', fontSize: 15 },
});
