import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';

import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from './AppNavigator';
import { verifyOtp, forgotPassword } from './api/auth';
import { getErrorMessage } from './utils/getErrorMessage';

/* =========================================================
   TYPES
========================================================= */

type Props = NativeStackScreenProps<RootStackParamList, 'OtpVerification'>;

const OTP_LENGTH = 4;

/* =========================================================
   COMPONENT
========================================================= */

const OtpVerificationScreen = ({ navigation, route }: Props) => {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  /* =======================================================
     EMAIL
  ======================================================= */

  const email = route.params.email;
  const [secondsLeft, setSecondsLeft] = useState(120);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  /* =======================================================
     OTP CHANGE
     4 DIGITS ONLY
  ======================================================= */

  const handleOtpChange = (value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
    setOtp(numericValue);
    setError('');
  };

  /* =======================================================
     VERIFY OTP
  ======================================================= */

  const handleVerify = async () => {
    if (secondsLeft <= 0) {
      setError('OTP has expired. Please resend OTP.');
      return;
    }
    if (otp.length !== OTP_LENGTH) {
      setError(`Please enter the complete ${OTP_LENGTH} digit OTP.`);
      return;
    }

    try {
      setLoading(true);
      await verifyOtp(email, otp);
      navigation.navigate('ResetPassword', { email });
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     RESEND OTP    
  ======================================================= */

  const handleResendOtp = async () => {
    try {
      setLoading(true);
      await forgotPassword(email);
      setOtp('');
      setError('');
      setSecondsLeft(120);
      Alert.alert('OTP sent', 'A new OTP has been sent to your email.');
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (err: any) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     BACK
  ======================================================= */

  const handleBack = () => {
    navigation.goBack();
  };

  /* =======================================================
     OTP BOXES
  ======================================================= */

  const renderOtpBoxes = () => {
    const boxes: React.ReactNode[] = [];

    for (let index = 0; index < OTP_LENGTH; index++) {
      const digit = otp[index] || '';

      boxes.push(
        <TouchableOpacity
          key={index}
          activeOpacity={0.8}
          style={[
            styles.otpBox,
            error && styles.otpBoxError,
            otp.length === index && styles.otpBoxActive,
          ]}
          onPress={() => inputRef.current?.focus()}>
          <Text style={styles.otpDigit}>{digit}</Text>
        </TouchableOpacity>,
      );
    }

    return boxes;
  };

  /* =======================================================
     UI
  ======================================================= */

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* DECORATIVE CIRCLES */}
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />

      {/* BACK BUTTON */}
      <View style={styles.fixedHeader}>
        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={handleBack}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
      </View>

      {/* KEYBOARD */}
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={20}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === 'ios' ? 'interactive' : 'on-drag'
          }
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
          scrollEnabled={true}
          bounces={true}
          alwaysBounceVertical={true}>
          <View style={styles.content}>
            {/* HEADER */}
            <View style={styles.header}>
              <Text style={styles.title}>Verify OTP</Text>

              <Text style={styles.subtitle}>
                Enter the {OTP_LENGTH} digit OTP sent to
              </Text>

              <Text style={styles.emailText}>{email}</Text>
            </View>

            {/* FORM CARD */}
            <View style={styles.formCard}>
              <Text style={styles.otpLabel}>Enter OTP</Text>

              {/* OTP BOXES */}
              <View style={styles.otpContainer}>{renderOtpBoxes()}</View>

              {/* REAL INPUT */}
              <TextInput
                ref={inputRef}
                value={otp}
                onChangeText={handleOtpChange}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                autoFocus={true}
                editable={!loading}
                style={styles.hiddenInput}
                caretHidden={true}
                contextMenuHidden={true}
                autoCorrect={false}
                autoCapitalize="none"
              />

              {/* ERROR */}
              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              {/* VERIFY BUTTON */}
              <TouchableOpacity
                style={[
                  styles.verifyButton,
                  (otp.length !== OTP_LENGTH || loading) &&
                  styles.buttonDisabled,
                ]}
                activeOpacity={0.8}
                onPress={handleVerify}
                disabled={otp.length !== OTP_LENGTH || loading}>
                <Text style={styles.verifyText}>
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </Text>

                <Text style={styles.arrow}>→</Text>
              </TouchableOpacity>

              {/* RESEND */}
              <View style={styles.resendContainer}>
                <Text style={styles.resendText}>Didn't receive the OTP?</Text>

                {secondsLeft > 0 ? (
                  <Text style={styles.resendLink}>
                    Expires in {formatTimer(secondsLeft)}
                  </Text>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={handleResendOtp}
                    disabled={loading}>
                    <Text style={styles.resendLink}>Resend OTP</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* CHANGE EMAIL */}
              <TouchableOpacity
                style={styles.changeEmailButton}
                activeOpacity={0.7}
                onPress={() => navigation.goBack()}>
                <Text style={styles.changeEmailText}>Change Email</Text>
              </TouchableOpacity>
            </View>

            {/* FOOTER */}
            <Text style={styles.footerText}>
              Your account security is our priority.
            </Text>

            <View style={styles.bottomSpace} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default OtpVerificationScreen;

/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  keyboardView: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: '5%',
    paddingTop: 90,
    paddingBottom: 40,
    justifyContent: 'center',
  },

  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    justifyContent: 'center',
  },

  // DECORATIVE CIRCLES
  circleOne: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: '#8B5CF6',
    opacity: 0.1,
    top: -100,
    right: -90,
  },

  circleTwo: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: '#2563EB',
    opacity: 0.07,
    bottom: 60,
    left: -100,
  },

  // BACK BUTTON
  fixedHeader: {
    position: 'absolute',
    top: 20,
    left: '5%',
    right: '5%',
    zIndex: 100,
    elevation: 100,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },

  backIcon: {
    color: '#111827',
    fontSize: 34,
    fontWeight: '300',
    marginTop: -4,
  },

  // HEADER
  header: {
    alignItems: 'center',
    marginBottom: 25,
  },

  title: {
    color: '#111827',
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },

  subtitle: {
    color: '#6B7280',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  emailText: {
    color: '#7C3AED',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },

  // FORM CARD
  formCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },

  otpLabel: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },

  // OTP
  otpContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 8,
  },

  otpBox: {
    width: 56,
    height: 56,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  otpBoxActive: {
    borderColor: '#7C3AED',
    borderWidth: 2,
  },

  otpBoxError: {
    borderColor: '#EF4444',
  },

  otpDigit: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '700',
  },

  // HIDDEN INPUT
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: 0,
    top: 0,
  },

  // ERROR
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 8,
  },

  // VERIFY BUTTON
  verifyButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#7C3AED',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    elevation: 5,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  verifyText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  arrow: {
    color: '#FFFFFF',
    fontSize: 22,
    marginLeft: 10,
    marginTop: -2,
  },

  // RESEND
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },

  resendText: {
    color: '#6B7280',
    fontSize: 13,
  },

  resendLink: {
    color: '#7C3AED',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 5,
  },

  // CHANGE EMAIL
  changeEmailButton: {
    alignItems: 'center',
    marginTop: 18,
  },

  changeEmailText: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '700',
  },

  // FOOTER
  footerText: {
    color: '#9CA3AF',
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 22,
    paddingHorizontal: 20,
  },

  bottomSpace: {
    height: 30,
  },
});