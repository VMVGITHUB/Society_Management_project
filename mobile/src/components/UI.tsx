import React from 'react';
import {
  View, Text, ActivityIndicator, TouchableOpacity,
  StyleSheet, StyleProp, ViewStyle, TextStyle,
} from 'react-native';

// ── Design tokens ──────────────────────────────────────────────────────────────
export const Colors = {
  blue:      '#3B4FD4',
  blueLt:    '#EEF0FB',
  blueDk:    '#2e42c0',
  green:     '#2E7D32',
  greenLt:   '#E8F5E9',
  red:       '#C62828',
  redLt:     '#FFEBEE',
  amber:     '#E65100',
  amberLt:   '#FFF3E0',
  purple:    '#6A1B9A',
  purpleLt:  '#F3E5F5',
  gray:      '#546E7A',
  grayLt:    '#ECEFF1',
  border:    '#E0E0E0',
  text:      '#212121',
  text2:     '#616161',
  text3:     '#9E9E9E',
  bg:        '#F5F5F5',
  white:     '#FFFFFF',

  // Role accents
  admin:     '#3B4FD4',
  owner:     '#2E7D32',
  tenant:    '#6A1B9A',
  guard:     '#E65100',
};

export function roleColor(role?: string): string {
  return { SOCIETY_ADMIN: Colors.admin, OWNER: Colors.owner, TENANT: Colors.tenant, GUARD: Colors.guard }[role ?? ''] ?? Colors.blue;
}

// ── Status badge ───────────────────────────────────────────────────────────────
const BADGE_MAP: Record<string, { bg: string; text: string; label?: string }> = {
  PAID:             { bg: Colors.greenLt,  text: Colors.green },
  PENDING:          { bg: Colors.amberLt,  text: Colors.amber },
  OVERDUE:          { bg: Colors.redLt,    text: Colors.red },
  APPROVED:         { bg: Colors.blueLt,   text: Colors.blue },
  INSIDE:           { bg: Colors.greenLt,  text: Colors.green },
  EXITED:           { bg: Colors.grayLt,   text: Colors.gray },
  REJECTED:         { bg: Colors.redLt,    text: Colors.red },
  OPEN:             { bg: Colors.redLt,    text: Colors.red },
  IN_PROGRESS:      { bg: Colors.amberLt,  text: Colors.amber, label: 'In Progress' },
  RESOLVED:         { bg: Colors.greenLt,  text: Colors.green },
  CLOSED:           { bg: Colors.grayLt,   text: Colors.gray },
  OWNER_OCCUPIED:   { bg: Colors.blueLt,   text: Colors.blue,  label: 'Owner' },
  TENANT_OCCUPIED:  { bg: Colors.purpleLt, text: Colors.purple,label: 'Tenant' },
  VACANT:           { bg: Colors.grayLt,   text: Colors.gray },
  MORNING:          { bg: Colors.blueLt,   text: Colors.blue },
  AFTERNOON:        { bg: Colors.amberLt,  text: Colors.amber },
  NIGHT:            { bg: Colors.grayLt,   text: Colors.gray },
  HIGH:             { bg: Colors.redLt,    text: Colors.red },
  URGENT:           { bg: Colors.redLt,    text: Colors.red },
  MEDIUM:           { bg: Colors.amberLt,  text: Colors.amber },
  LOW:              { bg: Colors.greenLt,  text: Colors.green },
  SUCCESS:          { bg: Colors.greenLt,  text: Colors.green },
};

export function StatusBadge({ status, style }: { status: string; style?: StyleProp<ViewStyle> }) {
  const s = BADGE_MAP[status] ?? { bg: Colors.grayLt, text: Colors.gray };
  return (
    <View style={[{ backgroundColor: s.bg, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' }, style]}>
      <Text style={{ color: s.text, fontSize: 10, fontWeight: '700' }}>{s.label ?? status}</Text>
    </View>
  );
}

// ── Card ────────────────────────────────────────────────────────────────────────
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 16, marginBottom: 12 }, style]}>
      {children}
    </View>
  );
}

export function CardTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text }}>{children}</Text>
      {action}
    </View>
  );
}

// ── Stat card ───────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  const c = color ?? Colors.blue;
  return (
    <View style={{ backgroundColor: Colors.white, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, padding: 14, flex: 1, borderTopWidth: 3, borderTopColor: c }}>
      <Text style={{ fontSize: 11, color: Colors.text3, marginBottom: 4 }}>{label}</Text>
      <Text style={{ fontSize: 22, fontWeight: '800', color: c }}>{value}</Text>
      {sub && <Text style={{ fontSize: 11, color: Colors.text3, marginTop: 4 }}>{sub}</Text>}
    </View>
  );
}

// ── Button ───────────────────────────────────────────────────────────────────────
interface BtnProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'default' | 'danger' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  full?: boolean;
}

export function Btn({ label, onPress, variant = 'default', size = 'md', disabled, style, textStyle, full }: BtnProps) {
  const bgMap = { primary: Colors.blue, default: Colors.white, danger: Colors.redLt, success: Colors.greenLt, warning: Colors.amberLt };
  const txMap = { primary: '#fff', default: Colors.text, danger: Colors.red, success: Colors.green, warning: Colors.amber };
  const pad   = { sm: { paddingHorizontal: 12, paddingVertical: 6 }, md: { paddingHorizontal: 16, paddingVertical: 10 }, lg: { paddingHorizontal: 20, paddingVertical: 14 } };
  const fsize = { sm: 12, md: 13, lg: 15 };
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
      style={[{ backgroundColor: bgMap[variant], borderRadius: 8, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1, ...(full ? { width: '100%' } : {}) }, pad[size], style]}
    >
      <Text style={[{ color: txMap[variant], fontWeight: '600', fontSize: fsize[size] }, textStyle]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Loading / Empty ──────────────────────────────────────────────────────────────
export function Loading({ color }: { color?: string }) {
  return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}><ActivityIndicator size="large" color={color ?? Colors.blue} /></View>;
}

export function Empty({ message = 'No data found', icon = '📭' }: { message?: string; icon?: string }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
      <Text style={{ fontSize: 36, marginBottom: 12 }}>{icon}</Text>
      <Text style={{ fontSize: 14, color: Colors.text3, textAlign: 'center' }}>{message}</Text>
    </View>
  );
}

// ── Avatar ───────────────────────────────────────────────────────────────────────
export function Avatar({ name, size = 36, bg, style }: { name?: string; size?: number; bg?: string; style?: StyleProp<ViewStyle> }) {
  const initials = (name ?? '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? Colors.blue, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}

// ── Divider ──────────────────────────────────────────────────────────────────────
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: Colors.border, marginVertical: 12 }, style]} />;
}

// ── Row ───────────────────────────────────────────────────────────────────────────
export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}

// ── SummaryRow ────────────────────────────────────────────────────────────────────
export function SummaryRow({ label, value, bold, color }: { label: string; value: string; bold?: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
      <Text style={{ fontSize: 13, color: Colors.text2 }}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: bold ? '800' : '500', color: color ?? Colors.text }}>{value}</Text>
    </View>
  );
}
