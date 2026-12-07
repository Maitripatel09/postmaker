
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
import { resetPassword } from './api/auth';

type Props = NativeStackScreenProps<RootStackParamList, 'ResetPassword'>;

type ResetPasswordForm = {
  password: string;
  confirmPassword: string;
};

const ResetPasswordScreen = ({ navigation, route }: Props) => {
  // Keep all Hooks at the top level of this component.
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isValid },
  } = useForm<ResetPasswordForm>({
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
    mode: 'onChange',
  });

  const password = watch('password');

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('SignIn');
    }
  };

  const onSubmit = async (data: ResetPasswordForm) => {
    if (loading) {
      return;
    }

    const email = route.params?.email;

    if (!email) {
      Alert.alert(
        'Error',
        'Email is missing. Please restart the Forgot Password process.',
      );
      return;
    }

    setLoading(true);

    try {
      const result = await resetPassword(
        email.trim().toLowerCase(),
        data.password,
        data.confirmPassword,
      );

      Alert.alert(
        'Success',
        result.message || 'Password reset successfully.',
        [
          {
            text: 'Sign In',
            onPress: () => navigation.navigate('SignIn'),
          },
        ],
      );
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        'Password reset failed. Please try again.';

      Alert.alert('Reset Password Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.purpleCircle} />
      <View style={styles.blueCircle} />

      <View style={styles.fixedHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}>
          <Text style={styles.backArrow}>‹</Text>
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
          nestedScrollEnabled
          bounces
          alwaysBounceVertical>
          <View style={styles.content}>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Reset Password</Text>
              <Text style={styles.subtitle}>
                Create a new 6 digit password for your account.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.label}>
                New Password
                <Text style={styles.required}> *</Text>
              </Text>

              <Controller
                control={control}
                name="password"
                rules={{
                  required: 'Password is required',
                  pattern: {
                    value: /^\d{6}$/,
                    message: 'Password must be exactly 6 digits',
                  },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={styles.passwordContainer}>
                    <TextInput
                      style={[
                        styles.input,
                        styles.passwordInput,
                        errors.password && styles.inputError,
                      ]}
                      placeholder="Enter 6 digit password"
                      placeholderTextColor="#9CA3AF"
                      value={value}
                      onChangeText={text =>
                        onChange(text.replace(/[^0-9]/g, '').slice(0, 6))
                      }
                      onBlur={onBlur}
                      secureTextEntry={!showPassword}
                      keyboardType="number-pad"
                      maxLength={6}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />

                    <TouchableOpacity
                      style={styles.eyeButton}
                      onPress={() =>
                        setShowPassword(previous => !previous)
                      }
                      activeOpacity={0.7}>
                      <Text style={styles.eyeText}>
                        {showPassword ? 'Hide' : 'Show'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              />

              {errors.password && (
                <Text style={styles.errorText}>
                  {errors.password.message}
                </Text>
              )}

              <Text style={styles.hint}>
                Password must contain exactly 6 numbers.
              </Text>

              <Text style={[styles.label, styles.confirmLabel]}>
                Confirm Password
                <Text style={styles.required}> *</Text>
              </Text>

              <Controller
                control={control}
                name="confirmPassword"
                rules={{
                  required: 'Please confirm your password',
                  validate: value =>
                    value === password || 'Passwords do not match',
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={styles.passwordContainer}>
                    <TextInput
                      style={[
                        styles.input,
                        styles.passwordInput,
                        errors.confirmPassword && styles.inputError,
                      ]}
                      placeholder="Confirm 6 digit password"
                      placeholderTextColor="#9CA3AF"
                      value={value}
                      onChangeText={text =>
                        onChange(text.replace(/[^0-9]/g, '').slice(0, 6))
                      }
                      onBlur={onBlur}
                      secureTextEntry={!showConfirmPassword}
                      keyboardType="number-pad"
                      maxLength={6}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />

                    <TouchableOpacity
                      style={styles.eyeButton}
                      onPress={() =>
                        setShowConfirmPassword(previous => !previous)
                      }
                      activeOpacity={0.7}>
                      <Text style={styles.eyeText}>
                        {showConfirmPassword ? 'Hide' : 'Show'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              />

              {errors.confirmPassword && (
                <Text style={styles.errorText}>
                  {errors.confirmPassword.message}
                </Text>
              )}

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  (!isValid || loading) && styles.buttonDisabled,
                ]}
                onPress={() => {
                  handleSubmit(onSubmit)();
                }} disabled={!isValid || loading}
                activeOpacity={0.8}>
                <Text style={styles.primaryButtonText}>
                  {loading ? 'Updating...' : 'Update Password'}
                </Text>

                {!loading && (
                  <Text style={styles.buttonArrow}>→</Text>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.footerText}>
              Your password will be updated securely.
            </Text>

            <View style={styles.bottomSpace} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ResetPasswordScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7FF',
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
  },
  purpleCircle: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#8B5CF6',
    opacity: 0.1,
    top: -100,
    right: -100,
  },
  blueCircle: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#2563EB',
    opacity: 0.07,
    bottom: -80,
    left: -100,
  },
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
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  backArrow: {
    fontSize: 34,
    color: '#111827',
    fontWeight: '300',
    marginTop: -4,
  },
  titleContainer: {
    marginBottom: 25,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 9,
  },
  confirmLabel: {
    marginTop: 2,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    height: 54,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 15,
    fontSize: 15,
    color: '#111827',
    marginBottom: 5,
  },
  passwordContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 65,
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 5,
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  eyeText: {
    color: '#7C3AED',
    fontSize: 13,
    fontWeight: '700',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    marginBottom: 10,
    marginLeft: 3,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: '#9CA3AF',
    marginTop: 5,
    marginBottom: 20,
  },
  primaryButton: {
    height: 56,
    backgroundColor: '#7C3AED',
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  buttonArrow: {
    color: '#FFFFFF',
    fontSize: 22,
    marginLeft: 10,
    marginTop: -2,
  },
  footerText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 25,
    paddingHorizontal: 20,
  },
  bottomSpace: {
    height: 40,
  },
});
