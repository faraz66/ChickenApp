import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView,
  Platform, ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, radii, spacing } from '../../src/theme';
import { api } from '../../src/api';
import { useAuth, useI18n } from '../../src/store';

export default function Login() {
  const router = useRouter();
  const { setAuth } = useAuth();
  const { t } = useI18n();
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSendOtp() {
    if (mobile.length !== 10) {
      Alert.alert('Invalid', 'Please enter a 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      await api.sendOtp('+91' + mobile);
      setStep('otp');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to send OTP');
    }
    setLoading(false);
  }

  async function handleVerify() {
    if (otp.length !== 6) {
      Alert.alert('Invalid', 'Please enter the 6-digit OTP');
      return;
    }
    setLoading(true);
    try {
      const res = await api.verifyOtp('+91' + mobile, otp);
      await setAuth(res.user, res.token);
      if (res.user.locality) router.replace('/(tabs)');
      else router.replace('/auth/locality');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'OTP verification failed');
    }
    setLoading(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            <View style={styles.blob1} />
            <View style={styles.blob2} />
            <View style={styles.logoCircle}>
              <MaterialCommunityIcons name="food-turkey" size={56} color={colors.primary} />
            </View>
            <Text style={styles.brand}>{t('appName')}</Text>
            <Text style={styles.tag}>{t('tagline')}</Text>
          </View>

          <View style={styles.sheet}>
            <Text style={styles.title}>{t('welcome')}</Text>
            {step === 'mobile' ? (
              <>
                <Text style={styles.label}>{t('enterMobile')}</Text>
                <View style={styles.inputRow}>
                  <Text style={styles.prefix}>+91</Text>
                  <TextInput
                    testID="mobile-input"
                    value={mobile}
                    onChangeText={(v) => setMobile(v.replace(/\D/g, '').slice(0, 10))}
                    keyboardType="number-pad"
                    placeholder="98765 43210"
                    placeholderTextColor={colors.textSubtle}
                    style={styles.input}
                    maxLength={10}
                  />
                </View>
                <TouchableOpacity
                  testID="send-otp-btn"
                  style={[styles.cta, loading && { opacity: 0.6 }]}
                  onPress={handleSendOtp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.ctaText}>{t('sendOtp')}</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.label}>{t('enterOtp')}</Text>
                <TextInput
                  testID="otp-input"
                  value={otp}
                  onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  placeholder="1 2 3 4 5 6"
                  placeholderTextColor={colors.textSubtle}
                  style={[styles.input, styles.otpInput]}
                  maxLength={6}
                />
                <Text style={styles.hint}>{t('otpHint')}</Text>
                <TouchableOpacity
                  testID="verify-otp-btn"
                  style={[styles.cta, loading && { opacity: 0.6 }]}
                  onPress={handleVerify}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.ctaText}>{t('verifyOtp')}</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setStep('mobile')} style={{ marginTop: 14, alignSelf: 'center' }}>
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>Change mobile</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.trustRow}>
              <View style={styles.trustChip}>
                <MaterialCommunityIcons name="shield-check-outline" size={14} color={colors.success} />
                <Text style={styles.trustText}>FSSAI Certified</Text>
              </View>
              <View style={styles.trustChip}>
                <MaterialCommunityIcons name="leaf" size={14} color={colors.fresh} />
                <Text style={styles.trustText}>Fresh Daily</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primary },
  top: { minHeight: 280, alignItems: 'center', justifyContent: 'center', paddingTop: 40, paddingBottom: 40, position: 'relative' },
  blob1: { position: 'absolute', top: -40, right: -40, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.primaryLight, opacity: 0.4 },
  blob2: { position: 'absolute', top: 60, left: -20, width: 120, height: 120, borderRadius: 60, backgroundColor: colors.accent, opacity: 0.3 },
  logoCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 16, letterSpacing: -0.5 },
  tag: { color: '#FFE8DE', fontSize: 14, marginTop: 4 },
  sheet: { flex: 1, backgroundColor: colors.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: spacing.xl, marginTop: -24 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 8 },
  label: { color: colors.textMuted, fontSize: 13, marginTop: 12, marginBottom: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, paddingHorizontal: 14 },
  prefix: { color: colors.text, fontWeight: '700', marginRight: 8 },
  input: { flex: 1, paddingVertical: 16, fontSize: 16, color: colors.text },
  otpInput: { backgroundColor: colors.bgPaper, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, paddingHorizontal: 14, letterSpacing: 8, textAlign: 'center', fontWeight: '700' },
  hint: { color: colors.accentDark, marginTop: 6, fontSize: 12 },
  cta: { backgroundColor: colors.primary, borderRadius: radii.xl, paddingVertical: 16, alignItems: 'center', marginTop: 20 },
  ctaText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  trustRow: { flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 24 },
  trustChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bgSubtle, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  trustText: { fontSize: 12, color: colors.text, fontWeight: '600' },
});
