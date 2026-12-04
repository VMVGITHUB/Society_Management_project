/**
 * Owner's Tenant Dashboard - View and manage all tenants
 * Shows: Tenant list, lease expiry, rent status, quick actions
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { api } from '../api/client-updated';
import { Colors, Card, Badge, Button } from '../components/UI';

export default function MyTenantsScreen({ navigation }) {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadTenants();
  }, []);

  const loadTenants = async () => {
    try {
      setLoading(true);
      const response = await api.getMyTenants();
      setTenants(response.data || []);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to load tenants');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getLeaseStatusColor = (status: string) => {
    switch (status) {
      case 'EXPIRED':
        return { bg: '#FFEBEE', text: '#C62828', label: 'Expired' };
      case 'EXPIRING_SOON':
        return { bg: '#FFF3E0', text: '#E65100', label: 'Expiring Soon' };
      case 'ACTIVE':
        return { bg: '#E8F5E9', text: '#2E7D32', label: 'Active' };
      default:
        return { bg: '#F5F5F5', text: '#616161', label: status };
    }
  };

  const handleExtendLease = (tenant) => {
    Alert.prompt(
      'Extend Lease',
      `Enter new lease end date for ${tenant.name}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Extend',
          onPress: async (newDate) => {
            if (!newDate) return;
            try {
              await api.extendLease(tenant.tenant_id, newDate);
              Alert.alert('Success', 'Lease extended successfully');
              loadTenants();
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to extend lease');
            }
          },
        },
      ],
      'plain-text',
      tenant.lease_end
    );
  };

  const handleDeactivate = (tenant) => {
    Alert.alert(
      'Deactivate Tenant',
      `Are you sure you want to deactivate ${tenant.name}? This will mark them as moved out.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deactivateTenant(tenant.tenant_id);
              Alert.alert('Success', 'Tenant deactivated successfully');
              loadTenants();
            } catch (error) {
              Alert.alert('Error', error.message || 'Failed to deactivate tenant');
            }
          },
        },
      ]
    );
  };

  const renderTenant = ({ item }) => {
    const statusInfo = getLeaseStatusColor(item.lease_status);
    const daysLeft = item.days_until_expiry;

    return (
      <Card style={styles.tenantCard}>
        <View style={styles.tenantHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.tenantName}>{item.name}</Text>
            <Text style={styles.flatNumber}>🏠 {item.flat_number}</Text>
          </View>
          <Badge
            label={statusInfo.label}
            bg={statusInfo.bg}
            color={statusInfo.text}
          />
        </View>

        <View style={styles.tenantDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Mobile:</Text>
            <Text style={styles.value}>{item.mobile}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Monthly Rent:</Text>
            <Text style={styles.value}>₹{item.monthly_rent?.toLocaleString()}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Lease Period:</Text>
            <Text style={styles.value}>
              {new Date(item.lease_start).toLocaleDateString()} - {new Date(item.lease_end).toLocaleDateString()}
            </Text>
          </View>
          {daysLeft !== null && (
            <View style={styles.detailRow}>
              <Text style={styles.label}>Days Remaining:</Text>
              <Text style={[styles.value, daysLeft <= 30 && { color: '#E65100', fontWeight: '600' }]}>
                {daysLeft > 0 ? daysLeft : 'Expired'}
              </Text>
            </View>
          )}
          {item.pays_maintenance && (
            <View style={styles.detailRow}>
              <Text style={styles.value}>✓ Pays maintenance</Text>
            </View>
          )}
        </View>

        <View style={styles.actions}>
          <Button
            label="Extend Lease"
            onPress={() => handleExtendLease(item)}
            variant="secondary"
            style={{ flex: 1, marginRight: 8 }}
          />
          <Button
            label="Move Out"
            onPress={() => handleDeactivate(item)}
            variant="danger"
            style={{ flex: 1 }}
          />
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Tenants</Text>
        <Text style={styles.subtitle}>
          {tenants.length} tenant{tenants.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {tenants.length === 0 && !loading ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No tenants found</Text>
          <Text style={styles.emptySubtext}>
            Tenants you add to your flats will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={tenants}
          renderItem={renderTenant}
          keyExtractor={(item) => item.tenant_id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadTenants} />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    padding: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.text2,
  },
  listContent: {
    padding: 16,
  },
  tenantCard: {
    marginBottom: 16,
  },
  tenantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tenantName: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  flatNumber: {
    fontSize: 14,
    color: Colors.text2,
  },
  tenantDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  label: {
    fontSize: 14,
    color: Colors.text2,
  },
  value: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.text2,
    textAlign: 'center',
  },
});
