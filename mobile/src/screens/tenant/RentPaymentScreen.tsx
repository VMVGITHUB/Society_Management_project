/**
 * Rent Payment Screen - For Tenants
 * Shows: Pending rent bills, payment history, pay rent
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

export default function RentPaymentScreen({ navigation }) {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);

  useEffect(() => {
    loadRentBills();
  }, []);

  const loadRentBills = async () => {
    try {
      setLoading(true);
      const response = await api.getRentBills();
      setBills(response.data || []);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to load rent bills');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handlePayRent = async (bill) => {
    Alert.alert(
      'Pay Rent',
      `Pay ₹${bill.total_amount.toLocaleString()} for ${bill.bill_month}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Pay Now',
          onPress: async () => {
            try {
              // In production, integrate with Razorpay/PayU
              const response = await api.payRentBill(bill.id, {
                payment_method: 'UPI',
                upi_app: 'GPAY',
              });
              
              Alert.alert(
                'Success',
                `Payment successful! Receipt: ${response.data.receipt_number}`,
                [{ text: 'OK', onPress: loadRentBills }]
              );
            } catch (error) {
              Alert.alert('Error', error.message || 'Payment failed');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return { bg: '#E8F5E9', text: '#2E7D32', label: 'Paid' };
      case 'PENDING':
        return { bg: '#FFF3E0', text: '#E65100', label: 'Pending' };
      case 'OVERDUE':
        return { bg: '#FFEBEE', text: '#C62828', label: 'Overdue' };
      default:
        return { bg: '#F5F5F5', text: '#616161', label: status };
    }
  };

  const renderBill = ({ item }) => {
    const statusInfo = getStatusColor(item.status);
    const isPending = item.status === 'PENDING' || item.status === 'OVERDUE';
    const hasLatePayment = item.penalty_amount > 0;

    return (
      <Card style={styles.billCard}>
        <View style={styles.billHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.billMonth}>
              {new Date(item.bill_month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </Text>
            <Text style={styles.flatNumber}>Flat: {item.flat_number}</Text>
            {item.owner_name && (
              <Text style={styles.ownerName}>Landlord: {item.owner_name}</Text>
            )}
          </View>
          <Badge
            label={statusInfo.label}
            bg={statusInfo.bg}
            color={statusInfo.text}
          />
        </View>

        <View style={styles.amountSection}>
          <View style={styles.amountRow}>
            <Text style={styles.amountLabel}>Rent Amount:</Text>
            <Text style={styles.amount}>₹{item.rent_amount.toLocaleString()}</Text>
          </View>
          
          {hasLatePayment && (
            <View style={styles.amountRow}>
              <Text style={[styles.amountLabel, { color: '#C62828' }]}>Late Fee:</Text>
              <Text style={[styles.amount, { color: '#C62828' }]}>
                ₹{item.penalty_amount.toLocaleString()}
              </Text>
            </View>
          )}
          
          <View style={[styles.amountRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Amount:</Text>
            <Text style={styles.totalAmount}>₹{item.total_amount.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.billFooter}>
          <Text style={styles.dueDate}>
            Due: {new Date(item.due_date).toLocaleDateString()}
          </Text>
          
          {item.status === 'PAID' && item.paid_at && (
            <Text style={styles.paidDate}>
              Paid: {new Date(item.paid_at).toLocaleDateString()}
            </Text>
          )}
        </View>

        {isPending && (
          <Button
            label={`Pay ₹${item.total_amount.toLocaleString()}`}
            onPress={() => handlePayRent(item)}
            full
            style={{ marginTop: 12 }}
          />
        )}
      </Card>
    );
  };

  const pendingBills = bills.filter(b => b.status === 'PENDING' || b.status === 'OVERDUE');
  const paidBills = bills.filter(b => b.status === 'PAID');
  const totalPending = pendingBills.reduce((sum, bill) => sum + bill.total_amount, 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Rent Payments</Text>
        {totalPending > 0 && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Total Pending</Text>
            <Text style={styles.summaryAmount}>₹{totalPending.toLocaleString()}</Text>
          </View>
        )}
      </View>

      {bills.length === 0 && !loading ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No rent bills</Text>
          <Text style={styles.emptySubtext}>
            Your rent bills will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={bills}
          renderItem={renderBill}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadRentBills} />
          }
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            pendingBills.length > 0 && (
              <Text style={styles.sectionTitle}>Pending Bills</Text>
            )
          }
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
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: '#E8F5E9',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2E7D32',
  },
  listContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
  },
  billCard: {
    marginBottom: 16,
  },
  billHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  billMonth: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  flatNumber: {
    fontSize: 14,
    color: Colors.text2,
  },
  ownerName: {
    fontSize: 12,
    color: Colors.text3,
    marginTop: 2,
  },
  amountSection: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  amountLabel: {
    fontSize: 14,
    color: Colors.text2,
  },
  amount: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  billFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dueDate: {
    fontSize: 12,
    color: Colors.text3,
  },
  paidDate: {
    fontSize: 12,
    color: '#2E7D32',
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
