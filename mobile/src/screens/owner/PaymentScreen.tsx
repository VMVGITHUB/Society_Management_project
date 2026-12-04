import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Alert, StyleSheet, ActivityIndicator } from 'react-native';
import { api, rupees } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Colors, Btn, Divider, SummaryRow, Row, roleColor } from '../../components/UI';

type Step = 'plan' | 'method' | 'confirm' | 'processing' | 'done';
type Plan = 'MONTHLY' | 'YEARLY';
type Method = 'CREDIT_CARD' | 'UPI';

export default function PaymentScreen({ navigation }: any) {
  const { user, societyId } = useAuthStore();
  const flat = user?.flat;
  const accent = roleColor(user?.role);

  const [step, setStep]     = useState<Step>('plan');
  const [plan, setPlan]     = useState<Plan>('MONTHLY');
  const [method, setMethod] = useState<Method>('CREDIT_CARD');
  const [upiApp, setUpiApp] = useState('GPay');
  const [card, setCard]     = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [upiId, setUpiId]   = useState('');
  const [receipt, setReceipt] = useState<any>(null);

  if (!flat) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 }}>
        <Text style={{ fontSize: 36, marginBottom: 12 }}>🏠</Text>
        <Text style={{ fontSize: 15, color: Colors.text2, textAlign: 'center' }}>No flat assigned yet.\nContact your society admin.</Text>
      </View>
    );
  }

  const base = plan === 'MONTHLY' ? flat.monthly_maintenance : flat.monthly_maintenance * 12;
  const disc = plan === 'YEARLY' ? Math.round(base * 0.10 * 100) / 100 : 0;
  const fee  = Math.round((base - disc) * 0.015 * 100) / 100;
  const total = Math.round((base - disc + fee) * 100) / 100;

  const fmtCard = (v: string) => v.replace(/\D/g,'').slice(0,16).replace(/(.{4})/g,'$1 ').trim();
  const fmtExp  = (v: string) => { const d=v.replace(/\D/g,''); return d.length>=2 ? d.slice(0,2)+'/'+d.slice(2,4) : d; };

  const validateMethod = () => {
    if (method === 'CREDIT_CARD') {
      if (card.number.replace(/\s/g,'').length !== 16) { Alert.alert('Error','Enter valid 16-digit card number'); return false; }
      if (!card.name.trim()) { Alert.alert('Error','Enter cardholder name'); return false; }
      if (!/^\d{2}\/\d{2}$/.test(card.expiry)) { Alert.alert('Error','Enter valid expiry MM/YY'); return false; }
      if (!/^\d{3,4}$/.test(card.cvv)) { Alert.alert('Error','Enter valid CVV'); return false; }
    } else {
      if (!upiId.includes('@')) { Alert.alert('Error','Enter valid UPI ID'); return false; }
    }
    return true;
  };

  const pay = async () => {
    setStep('processing');
    const today = new Date();
    const ps = today.toISOString().slice(0,7)+'-01';
    const pe = plan === 'MONTHLY'
      ? today.toISOString().slice(0,7)+'-'+new Date(today.getFullYear(),today.getMonth()+1,0).getDate()
      : today.getFullYear()+'-12-31';
    try {
      await new Promise(r => setTimeout(r, 2000));
      const r = await api.post('/payments/confirm', {
        flat_id: flat.id, plan_type: plan,
        period_start: ps, period_end: pe,
        payment_method: method,
        upi_app: method === 'UPI' ? upiApp : undefined,
        card_last4: method === 'CREDIT_CARD' ? card.number.replace(/\s/g,'').slice(-4) : undefined,
      });
      setReceipt(r.data);
      setStep('done');
    } catch (e: any) { Alert.alert('Payment Failed', e.message); setStep('confirm'); }
  };

  if (step === 'processing') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bg }}>
        <ActivityIndicator size="large" color={accent} />
        <Text style={{ fontSize: 16, fontWeight: '700', marginTop: 16, color: Colors.text }}>Processing payment...</Text>
        <Text style={{ fontSize: 13, color: Colors.text3, marginTop: 6 }}>Please wait, do not close</Text>
      </View>
    );
  }

  if (step === 'done' && receipt) {
    const rno = receipt.receipt_number ?? receipt.payment?.receipt_number;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={s.done}>
        <View style={s.successIcon}><Text style={{ fontSize: 32 }}>✓</Text></View>
        <Text style={s.successTitle}>Payment Successful!</Text>
        <Text style={s.successSub}>Receipt saved to your account</Text>
        <View style={s.receiptBox}>
          <Row style={{ justifyContent: 'space-between', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: Colors.border, marginBottom: 12 }}>
            <View><Text style={{ fontSize: 14, fontWeight: '700' }}>SocietyPro Receipt</Text><Text style={{ fontSize: 10, color: Colors.text3 }}>{rno}</Text></View>
            <Text style={{ fontSize: 11, color: Colors.text3 }}>{new Date().toLocaleDateString('en-IN')}</Text>
          </Row>
          <SummaryRow label="Flat" value={flat.flat_number} />
          <SummaryRow label="Plan" value={plan === 'MONTHLY' ? 'Monthly' : 'Yearly (10% off)'} />
          <SummaryRow label="Amount" value={rupees(base)} />
          {disc > 0 && <SummaryRow label="Discount" value={`−${rupees(disc)}`} color={Colors.green} />}
          <SummaryRow label="Processing fee" value={`₹${fee.toFixed(2)}`} />
          <SummaryRow label="Total Paid" value={rupees(total)} bold color={accent} />
        </View>
        <Btn label="Go Home" onPress={() => navigation.goBack()} variant="primary" full style={{ backgroundColor: accent, borderColor: accent }} />
      </ScrollView>
    );
  }

  // Step indicator
  const steps = ['Plan', 'Payment', 'Confirm'];
  const stepIdx = { plan: 0, method: 1, confirm: 2 }[step as string] ?? 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* Steps */}
      <Row style={s.stepRow}>
        {steps.map((lbl, i) => (
          <React.Fragment key={lbl}>
            <View style={[s.stepDot, i < stepIdx ? { backgroundColor: accent } : i === stepIdx ? { borderColor: accent } : {}]}>
              <Text style={[s.stepDotTxt, i < stepIdx ? { color: '#fff' } : i === stepIdx ? { color: accent } : {}]}>{i < stepIdx ? '✓' : i + 1}</Text>
            </View>
            <Text style={[s.stepLbl, i <= stepIdx ? { color: Colors.text, fontWeight: '600' } : {}]}>{lbl}</Text>
            {i < steps.length - 1 && <View style={[s.stepLine, i < stepIdx ? { backgroundColor: accent } : {}]} />}
          </React.Fragment>
        ))}
      </Row>

      {/* STEP 1: Plan */}
      {step === 'plan' && (
        <View>
          <Text style={s.sectionTitle}>Flat {flat.flat_number} · Choose Plan</Text>
          <Row style={{ gap: 12, marginBottom: 16 }}>
            {(['MONTHLY','YEARLY'] as Plan[]).map(p => (
              <TouchableOpacity key={p} style={[s.planCard, plan === p && { borderColor: accent, backgroundColor: accent+'11' }]} onPress={() => setPlan(p)}>
                {p === 'YEARLY' && plan !== 'YEARLY' && <View style={s.saveBadge}><Text style={s.saveBadgeTxt}>Save 10%</Text></View>}
                {plan === p && <View style={[s.checkBadge, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontSize: 10 }}>✓</Text></View>}
                <Text style={s.planName}>{p === 'MONTHLY' ? 'Monthly' : 'Yearly'}</Text>
                <Text style={[s.planAmt, { color: accent }]}>{p === 'MONTHLY' ? rupees(flat.monthly_maintenance) : rupees(flat.monthly_maintenance * 12 * 0.9)}</Text>
                <Text style={s.planSub}>{p === 'MONTHLY' ? 'per month' : '₹'+Math.round(flat.monthly_maintenance * 0.9).toLocaleString('en-IN')+'/mo × 12'}</Text>
              </TouchableOpacity>
            ))}
          </Row>
          <View style={s.infoBox}>
            <Text style={{ fontSize: 12, color: accent }}>{plan === 'YEARLY' ? '🎉 Annual plan saves '+rupees(disc)+' — 10% discount applied!' : '📅 Monthly billing — flexible, no commitment'}</Text>
          </View>
          <Btn label="Continue →" onPress={() => setStep('method')} variant="primary" full style={{ backgroundColor: accent, borderColor: accent, marginTop: 6 }} />
        </View>
      )}

      {/* STEP 2: Payment Method */}
      {step === 'method' && (
        <View>
          <Text style={s.sectionTitle}>Payment Method</Text>
          <Row style={{ gap: 12, marginBottom: 16 }}>
            {(['CREDIT_CARD','UPI'] as Method[]).map(m => (
              <TouchableOpacity key={m} style={[s.methodCard, method === m && { borderColor: accent, backgroundColor: accent+'11' }]} onPress={() => setMethod(m)}>
                <Text style={{ fontSize: 22, marginBottom: 4 }}>{m === 'CREDIT_CARD' ? '💳' : '📱'}</Text>
                <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.text }}>{m === 'CREDIT_CARD' ? 'Credit/Debit Card' : 'UPI'}</Text>
                <Text style={{ fontSize: 10, color: Colors.text3 }}>{m === 'CREDIT_CARD' ? 'Visa, MC, RuPay' : 'GPay, PhonePe, Paytm'}</Text>
              </TouchableOpacity>
            ))}
          </Row>

          {method === 'CREDIT_CARD' ? (
            <View>
              {/* Card Preview */}
              <View style={s.cardPreview}>
                <View style={s.ccChip} />
                <Text style={s.ccNum}>{card.number || '•••• •••• •••• ••••'}</Text>
                <Row style={{ justifyContent: 'space-between' }}>
                  <View><Text style={s.ccLabel}>NAME</Text><Text style={s.ccVal}>{card.name.toUpperCase() || 'YOUR NAME'}</Text></View>
                  <View><Text style={s.ccLabel}>EXPIRES</Text><Text style={s.ccVal}>{card.expiry || 'MM/YY'}</Text></View>
                </Row>
              </View>
              {[
                { label:'Card Number', placeholder:'1234 5678 9012 3456', key:'number', transform: fmtCard, keyType:'numeric' },
                { label:'Cardholder Name', placeholder:'Name on card', key:'name', keyType:'default' },
              ].map((f:any) => (
                <View key={f.key} style={{ marginBottom: 10 }}>
                  <Text style={s.label}>{f.label}</Text>
                  <TextInput style={s.input} placeholder={f.placeholder} keyboardType={f.keyType} value={card[f.key as keyof typeof card]} onChangeText={v => setCard({ ...card, [f.key]: f.transform ? f.transform(v) : v })} maxLength={f.key==='number'?19:undefined} placeholderTextColor={Colors.text3} />
                </View>
              ))}
              <Row style={{ gap: 10, marginBottom: 4 }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>Expiry</Text>
                  <TextInput style={s.input} placeholder="MM/YY" keyboardType="numeric" maxLength={5} value={card.expiry} onChangeText={v => setCard({ ...card, expiry: fmtExp(v) })} placeholderTextColor={Colors.text3} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>CVV</Text>
                  <TextInput style={s.input} placeholder="•••" keyboardType="numeric" maxLength={4} secureTextEntry value={card.cvv} onChangeText={v => setCard({ ...card, cvv: v.replace(/\D/g,'') })} placeholderTextColor={Colors.text3} />
                </View>
              </Row>
            </View>
          ) : (
            <View>
              <Text style={s.label}>Select UPI App</Text>
              <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {['GPay','PhonePe','Paytm','BHIM'].map(app => (
                  <TouchableOpacity key={app} style={[s.upiChip, upiApp === app && { backgroundColor: accent, borderColor: accent }]} onPress={() => setUpiApp(app)}>
                    <Text style={[{ fontSize: 12, fontWeight: '600', color: Colors.text2 }, upiApp === app && { color: '#fff' }]}>{app}</Text>
                  </TouchableOpacity>
                ))}
              </Row>
              <Text style={s.label}>UPI ID</Text>
              <TextInput style={[s.input, { marginBottom: 4 }]} placeholder="name@okaxis" keyboardType="email-address" value={upiId} onChangeText={setUpiId} autoCapitalize="none" placeholderTextColor={Colors.text3} />
            </View>
          )}

          <Row style={{ gap: 10, marginTop: 14 }}>
            <Btn label="← Back" onPress={() => setStep('plan')} style={{ flex: 1 }} />
            <Btn label="Review →" onPress={() => { if (validateMethod()) setStep('confirm'); }} variant="primary" style={{ flex: 2, backgroundColor: accent, borderColor: accent }} />
          </Row>
        </View>
      )}

      {/* STEP 3: Confirm */}
      {step === 'confirm' && (
        <View>
          <Text style={s.sectionTitle}>Review & Pay</Text>
          <View style={s.confirmBox}>
            <Text style={{ fontSize: 12, color: Colors.text2, marginBottom: 10 }}>
              {method === 'CREDIT_CARD' ? `Card ••••${card.number.replace(/\s/g,'').slice(-4)}` : `UPI via ${upiApp} — ${upiId}`}
            </Text>
            <SummaryRow label={`Plan (${plan})`} value={rupees(base)} />
            {disc > 0 && <SummaryRow label="Discount (10%)" value={`−${rupees(disc)}`} color={Colors.green} />}
            <SummaryRow label="Processing fee (1.5%)" value={`₹${fee.toFixed(2)}`} />
            <Divider style={{ marginVertical: 4 }} />
            <SummaryRow label="Total" value={rupees(total)} bold color={accent} />
          </View>
          <Text style={s.secNote}>🔒 256-bit SSL encrypted · PCI-DSS compliant</Text>
          <Btn label={`Pay ${rupees(total)}`} onPress={pay} variant="primary" full style={{ backgroundColor: accent, borderColor: accent, marginTop: 14, paddingVertical: 16 }} />
          <Btn label="← Back" onPress={() => setStep('method')} full style={{ marginTop: 8 }} />
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  stepRow:     { marginBottom: 20, alignItems: 'center' },
  stepDot:     { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  stepDotTxt:  { fontSize: 10, fontWeight: '700', color: Colors.text3 },
  stepLbl:     { fontSize: 10, color: Colors.text3, marginLeft: 4, marginRight: 4 },
  stepLine:    { flex: 1, height: 1, backgroundColor: Colors.border, marginHorizontal: 4 },
  sectionTitle:{ fontSize: 15, fontWeight: '700', marginBottom: 14, color: Colors.text },
  planCard:    { flex: 1, borderWidth: 2, borderColor: Colors.border, borderRadius: 12, padding: 14, position: 'relative', backgroundColor: Colors.white },
  planName:    { fontSize: 11, fontWeight: '600', color: Colors.text2, marginBottom: 4 },
  planAmt:     { fontSize: 20, fontWeight: '800' },
  planSub:     { fontSize: 10, color: Colors.text3, marginTop: 2 },
  saveBadge:   { position: 'absolute', top: 6, right: 6, backgroundColor: Colors.greenLt, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  saveBadgeTxt:{ fontSize: 9, fontWeight: '700', color: Colors.green },
  checkBadge:  { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  infoBox:     { backgroundColor: Colors.blueLt, borderRadius: 8, padding: 10, marginBottom: 14 },
  methodCard:  { flex: 1, borderWidth: 2, borderColor: Colors.border, borderRadius: 12, padding: 14, alignItems: 'center', backgroundColor: Colors.white },
  cardPreview: { background: undefined, borderRadius: 12, padding: 16, marginBottom: 14, minHeight: 90, backgroundColor: '#1a237e' },
  ccChip:      { width: 26, height: 16, backgroundColor: '#FFD54F', borderRadius: 3, marginBottom: 10 },
  ccNum:       { fontSize: 12, color: 'rgba(255,255,255,0.9)', letterSpacing: 3, marginBottom: 8, fontFamily: 'monospace' },
  ccLabel:     { fontSize: 9, color: 'rgba(255,255,255,0.5)' },
  ccVal:       { fontSize: 11, color: '#fff', fontWeight: '500' },
  label:       { fontSize: 12, fontWeight: '600', color: Colors.text2, marginBottom: 6 },
  input:       { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.text, backgroundColor: Colors.white },
  upiChip:     { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border },
  confirmBox:  { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 16, marginBottom: 10 },
  secNote:     { fontSize: 11, color: Colors.text3, textAlign: 'center', marginTop: 8 },
  done:        { padding: 20, alignItems: 'center' },
  successIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.greenLt, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  successTitle:{ fontSize: 22, fontWeight: '800', color: Colors.green, marginBottom: 4 },
  successSub:  { fontSize: 13, color: Colors.text3, marginBottom: 20 },
  receiptBox:  { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 16, width: '100%', marginBottom: 20 },
});
