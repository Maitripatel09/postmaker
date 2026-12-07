import React, { useState } from 'react';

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

import { Controller, useForm } from 'react-hook-form';

import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from './AppNavigator';
import { forgotPassword } from './api/auth';
import { getErrorMessage } from './utils/getErrorMessage';

// =========================================================
// TYPES
// =========================================================

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

type ForgotPasswordForm = {
  email: string;
};

// =========================================================
// COMPONENT
// =========================================================

const ForgotPasswordScreen = ({ navigation, route }: Props) => {
  const [loading, setLoading] = useState(false);

  // =======================================================
  // REACT HOOK FORM
  // =======================================================

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<ForgotPasswordForm>({
    defaultValues: {
      email: route.params?.email || '',
    },
    mode: 'onChange',
  });

  // =======================================================
  // SEND OTP
  // =======================================================

  const onSubmit = async (data: ForgotPasswordForm) => {
    const email = data.email.trim().toLowerCase();

    try {
      setLoading(true);
      await forgotPassword(email);
      navigation.navigate('OtpVerification', { email });
    } catch (err: any) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // =======================================================
  // SUBMIT FORM
  // IMPORTANT:
  // Do not use handleSubmit(onSubmit) directly
  // inside TouchableOpacity onPress.
  // =======================================================

  const submitForm = () => {
    handleSubmit(onSubmit)();
  };

  // =======================================================
  // BACK
  // =======================================================

  const handleBack = () => {
    navigation.goBack();
  };

  // =======================================================
  // UI
  // =======================================================

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* DECORATIVE CIRCLES */}
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />

      {/* FIXED BACK BUTTON */}
      <View style={styles.fixedHeader}>
        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={handleBack}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
      </View>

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
              <Text style={styles.title}>Forgot Password?</Text>

              <Text style={styles.subtitle}>
                Enter your email address and we'll send you an OTP to reset
                your password.
              </Text>
            </View>

            {/* FORM CARD */}
            <View style={styles.formCard}>
              {/* EMAIL INPUT */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>
                  Email <Text style={styles.required}>*</Text>
                </Text>

                <Controller
                  control={control}
                  name="email"
                  rules={{
                    required: 'Email is required',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Enter a valid email address',
                    },
                  }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, errors.email && styles.inputError]}
                      placeholder="Enter your email"
                      placeholderTextColor="#9CA3AF"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      editable={!loading}
                    />
                  )}
                />

                {errors.email && (
                  <Text style={styles.errorText}>{errors.email.message}</Text>
                )}
              </View>

              {/* SEND OTP BUTTON */}
              <TouchableOpacity
                testID="forgot-password-send-otp-button"
                style={[
                  styles.button,
                  (!isValid || loading) && styles.buttonDisabled,
                ]}
                activeOpacity={0.8}
                onPress={submitForm}
                disabled={!isValid || loading}>
                <Text style={styles.buttonText}>
                  {loading ? 'Sending...' : 'Send OTP'}
                </Text>

                <Text style={styles.arrow}>→</Text>
              </TouchableOpacity>

              {/* SIGN IN */}
              <View style={styles.bottomContainer}>
                <Text style={styles.bottomText}>Remember your password?</Text>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('SignIn')}>
                  <Text style={styles.signInLink}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* FOOTER */}
            <Text style={styles.footerText}>
              We'll help you get back into your account securely.
            </Text>

            <View style={styles.bottomSpace} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ForgotPasswordScreen;

// =========================================================
// STYLES
// =========================================================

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

  // FIXED BACK BUTTON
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
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 500,
    paddingHorizontal: 10,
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

  // INPUT
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },

  label: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },

  required: {
    color: '#EF4444',
  },

  input: {
    width: '100%',
    height: 54,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 13,
    paddingHorizontal: 15,
    color: '#111827',
    fontSize: 15,
  },

  inputError: {
    borderColor: '#EF4444',
  },

  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 3,
    lineHeight: 17,
  },

  // SEND OTP BUTTON
  button: {
    width: '100%',
    height: 56,
    backgroundColor: '#7C3AED',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  buttonText: {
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

  // SIGN IN
  bottomContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },

  bottomText: {
    color: '#6B7280',
    fontSize: 13,
  },

  signInLink: {
    color: '#7C3AED',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 5,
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