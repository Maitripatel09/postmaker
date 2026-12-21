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
  ActivityIndicator,
  Alert,
} from 'react-native';

import Icon from '@react-native-vector-icons/ionicons';
import { Controller, useForm } from 'react-hook-form';

import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from './AppNavigator';

// Connects this screen to the backend
import { signin } from './api/auth';
import { signInWithGoogle, authenticateWithBackend } from './utils/googleAuth';

// Token storage (save token after login)
import { tokenStorage } from './api/api';
import { hasSavedAppLanguage } from './Home/templateApi';


// ========================================
// TYPES
// ========================================

type Props = NativeStackScreenProps<
  RootStackParamList,
  'SignIn'
>;

type SignInForm = {
  email: string;
  password: string;
};

type Message = {
  type: 'success' | 'error';
  text: string;
} | null;


// ========================================
// HELPERS
// ========================================

/**
 * Finds the auth token in common response shapes.
 * Change this if your backend uses a different field name.
 */
const extractToken = (result: any): string | null => {
  const token =
    result?.token ??
    result?.accessToken ??
    result?.data?.token ??
    result?.data?.accessToken ??
    result?.data?.data?.token ??
    null;

  return typeof token === 'string' && token.length > 0 ? token : null;
};


// ========================================
// SIGN IN SCREEN
// ========================================

const SignInScreen = ({ navigation }: Props) => {

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const handleGoogleSignIn = async () => {
    setMessage(null);
    setIsGoogleLoading(true);
    try {
      const authResult = await signInWithGoogle();
      if (!authResult) {
        setIsGoogleLoading(false);
        return;
      }

      const backendRes = await authenticateWithBackend(authResult);
      if (backendRes?.token) {
        setMessage({
          type: 'success',
          text: 'Signed in with Google successfully! Opening Dashboard...',
        });

        setTimeout(() => {
          navigation.reset({
            index: 0,
            routes: [{ name: 'LanguageSelection' }],
          });
        }, 800);
      }
    } catch (error: any) {
      console.warn('[SignInScreen] Google Sign-In Error:', error);
      const isDevError =
        String(error?.message || error).includes('DEVELOPER_ERROR') ||
        error?.code === '10' ||
        error?.code === 10;

      if (isDevError && __DEV__) {
        Alert.alert(
          'Firebase Setup Required (DEVELOPER_ERROR)',
          'Google Play Services requires your local debug SHA-1 fingerprint in the Firebase Console.\n\nSHA-1:\n5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25\n\nWould you like to test the Google Sign-In flow now with a simulated Google account?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Test Demo Google Login',
              onPress: async () => {
                try {
                  setIsGoogleLoading(true);
                  const demoRes = await authenticateWithBackend({
                    idToken: `dev_mock_${Date.now()}`,
                    user: {
                      id: `google_user_${Date.now()}`,
                      name: 'Google User (Test)',
                      email: 'google.tester@digitalpost.app',
                      photo: null,
                    },
                  });
                  if (demoRes?.token) {
                    setMessage({
                      type: 'success',
                      text: 'Signed in with Google successfully! Opening Dashboard...',
                    });
                    setTimeout(() => {
                      navigation.reset({
                        index: 0,
                        routes: [{ name: 'LanguageSelection' }],
                      });
                    }, 800);
                  }
                } catch (e: any) {
                  Alert.alert('Login Error', e.message);
                } finally {
                  setIsGoogleLoading(false);
                }
              },
            },
          ],
        );
      } else {
        Alert.alert(
          'Google Sign-In',
          error?.message || 'Failed to sign in with Google. Please try again.',
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };


  // ========================================
  // FORM
  // ========================================

  const {
    control,
    handleSubmit,
    getValues,
    setError,
    formState: { errors },
  } = useForm<SignInForm>({
    defaultValues: {
      email: '',
      password: '',
    },

    mode: 'onChange',
  });


  // ========================================
  // SIGN IN (calls the backend)
  // ========================================

  const onSubmit = async (data: SignInForm) => {
    setMessage(null);
    setLoading(true);

    try {
      const email = data.email.trim().toLowerCase();
      const password = String(data.password).trim();

      const result = await signin(email, password);

      console.log('Signin success:', result);

      const token = extractToken(result);

      if (!token) {
        throw new Error(
          'Token not found in login response. Check the console for the response shape.',
        );
      }

      // Token save: next app start par login pachhi j Dashboard khulse
      await tokenStorage.set(token);

      setMessage({
        type: 'success',
        text: 'Signed in successfully! Opening Dashboard...',
      });

      setTimeout(() => {
        // reset: back button thi login screen pachhi nahi aave
        navigation.reset({
          index: 0,
          routes: [{ name: 'LanguageSelection' }],
        });
      }, 1000);
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        'Sign in failed. Please try again.';

      setError('password', {
        type: 'server',
        message: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // SUBMIT
  // ========================================

  const submitForm = () => {

    console.log('Sign In button clicked');

    handleSubmit(onSubmit)();
  };


  // ========================================
  // BACK BUTTON
  // ALWAYS GO HOME
  // ========================================

  const handleBack = () => {

    navigation.navigate('Home');
  };


  // ========================================
  // SIGN UP
  // ========================================

  const handleSignUp = () => {

    navigation.navigate('SignUp');
  };


  // ========================================
  // FORGOT PASSWORD
  // ========================================

  const handleForgotPassword = () => {

    console.log('Forgot Password clicked');

    const email = getValues('email').trim();

    console.log(
      'Email passed to Forgot Password:',
      email,
    );

    navigation.navigate('ForgotPassword', {
      email: email,
    });
  };


  // ========================================
  // UI
  // ========================================

  return (
    <SafeAreaView style={styles.container}>

      <StatusBar
        barStyle="dark-content"
      />


      {/* ========================================
          BACKGROUND CIRCLES
      ======================================== */}

      <View style={styles.circleOne} />

      <View style={styles.circleTwo} />


      {/* ========================================
          FIXED BACK BUTTON
      ======================================== */}

      <View style={styles.fixedHeader}>

        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          hitSlop={{
            top: 10,
            bottom: 10,
            left: 10,
            right: 10,
          }}
          onPress={handleBack}
        >

          <Text style={styles.backIcon}>
            ‹
          </Text>

        </TouchableOpacity>

      </View>


      {/* ========================================
          KEYBOARD AVOIDING VIEW
      ======================================== */}

      <KeyboardAvoidingView
        style={styles.keyboardView}

        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : 'height'
        }

        keyboardVerticalOffset={20}
      >

        {/* ========================================
            SCROLL VIEW
        ======================================== */}

        <ScrollView
          style={styles.scrollView}

          contentContainerStyle={
            styles.scrollContainer
          }

          keyboardShouldPersistTaps="handled"

          keyboardDismissMode={
            Platform.OS === 'ios'
              ? 'interactive'
              : 'on-drag'
          }

          showsVerticalScrollIndicator={false}

          nestedScrollEnabled={true}

          scrollEnabled={true}

          bounces={true}

          alwaysBounceVertical={true}
        >

          {/* ========================================
              CONTENT
          ======================================== */}

          <View style={styles.content}>

            {/* ========================================
                HEADER
            ======================================== */}

            <View style={styles.header}>

              <Text style={styles.title}>
                Welcome Back
              </Text>

              <Text style={styles.subtitle}>
                Sign in to continue to your account
              </Text>

            </View>


            {/* ========================================
                FORM CARD
            ======================================== */}

            <View style={styles.formCard}>

              {/* ======================================
                  EMAIL
              ====================================== */}

              <View style={styles.inputContainer}>

                <Text style={styles.label}>

                  Email{' '}

                  <Text style={styles.required}>
                    *
                  </Text>

                </Text>


                <Controller
                  control={control}

                  name="email"

                  rules={{
                    required:
                      'Email is required',

                    pattern: {
                      value:
                        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

                      message:
                        'Enter a valid email address',
                    },
                  }}

                  render={({
                    field: {
                      onChange,
                      onBlur,
                      value,
                    },
                  }) => (

                    <TextInput
                      style={[
                        styles.input,

                        errors.email &&
                        styles.inputError,
                      ]}

                      placeholder="Enter your email"

                      placeholderTextColor="#9CA3AF"

                      value={value}

                      onChangeText={onChange}

                      onBlur={onBlur}

                      keyboardType="email-address"

                      autoCapitalize="none"

                      autoCorrect={false}

                      returnKeyType="next"
                    />

                  )}
                />


                {errors.email && (

                  <Text style={styles.errorText}>
                    {errors.email.message}
                  </Text>

                )}

              </View>


              {/* ======================================
                  PASSWORD
              ====================================== */}

              <View style={styles.inputContainer}>

                <Text style={styles.label}>

                  Password{' '}

                  <Text style={styles.required}>
                    *
                  </Text>

                </Text>


                <View
                  style={[
                    styles.passwordWrapper,

                    errors.password &&
                    styles.inputError,
                  ]}
                >

                  <Controller
                    control={control}

                    name="password"

                    rules={{

                      required:
                        'Password is required',

                      pattern: {
                        value:
                          /^[0-9]+$/,

                        message:
                          'Password must contain numbers only',
                      },

                      minLength: {
                        value: 6,

                        message:
                          'Password must be exactly 6 numbers',
                      },

                      maxLength: {
                        value: 6,

                        message:
                          'Password must be exactly 6 numbers',
                      },
                    }}

                    render={({
                      field: {
                        onChange,
                        onBlur,
                        value,
                      },
                    }) => (

                      <TextInput
                        style={
                          styles.passwordInput
                        }

                        placeholder="Enter 6 digit password"

                        placeholderTextColor="#9CA3AF"

                        value={value}

                        onChangeText={onChange}

                        onBlur={onBlur}

                        keyboardType="number-pad"

                        secureTextEntry={
                          !showPassword
                        }

                        maxLength={6}

                        returnKeyType="done"
                      />

                    )}
                  />


                  {/* SHOW / HIDE */}

                  <TouchableOpacity
                    style={styles.eyeButton}

                    activeOpacity={0.7}

                    onPress={() =>
                      setShowPassword(
                        !showPassword,
                      )
                    }
                  >

                    <Text style={styles.eyeText}>

                      {showPassword
                        ? 'HIDE'
                        : 'SHOW'}

                    </Text>

                  </TouchableOpacity>

                </View>


                {/* Errors (validation or backend) appear here */}

                {errors.password && (

                  <Text style={styles.errorText}>
                    {errors.password.message}
                  </Text>

                )}


                <Text style={styles.helperText}>
                  Password must contain exactly 6 numbers
                </Text>

              </View>


              {/* ======================================
                  FORGOT PASSWORD
              ====================================== */}

              <TouchableOpacity
                style={styles.forgotButton}

                activeOpacity={0.7}

                onPress={
                  handleForgotPassword
                }
              >

                <Text style={styles.forgotText}>
                  Forgot Password?
                </Text>

              </TouchableOpacity>


              {/* ======================================
                  SUCCESS MESSAGE (green)
              ====================================== */}

              {message && (

                <View style={styles.successBox}>

                  <Text style={styles.successText}>
                    {message.text}
                  </Text>

                </View>

              )}


              {/* ======================================
                  SIGN IN BUTTON
              ====================================== */}

              <TouchableOpacity
                testID="signin-submit-button"
                activeOpacity={0.8}

                style={[
                  styles.signInButton,

                  loading &&
                  styles.buttonDisabled,
                ]}

                disabled={loading}

                onPress={submitForm}
              >

                <Text
                  style={
                    styles.signInButtonText
                  }
                >
                  {loading
                    ? 'Signing In...'
                    : 'Sign In'}
                </Text>

                {!loading && (
                  <Text style={styles.arrow}>
                    →
                  </Text>
                )}

              </TouchableOpacity>


              {/* ======================================
                  OR DIVIDER
              ====================================== */}

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>


              {/* ======================================
                  CONTINUE WITH GOOGLE
              ====================================== */}

              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.googleButton,
                  isGoogleLoading && styles.buttonDisabled,
                ]}
                disabled={isGoogleLoading || loading}
                onPress={handleGoogleSignIn}
              >
                {isGoogleLoading ? (
                  <ActivityIndicator size="small" color="#4285F4" />
                ) : (
                  <>
                    <Icon
                      name="logo-google"
                      size={19}
                      color="#EA4335"
                      style={styles.googleIcon}
                    />
                    <Text style={styles.googleButtonText}>
                      Continue with Google
                    </Text>
                  </>
                )}
              </TouchableOpacity>


              {/* ======================================
                  SIGN UP
              ====================================== */}

              <View style={styles.signupContainer}>

                <Text style={styles.signupText}>
                  Don't have an account?
                </Text>


                <TouchableOpacity
                  activeOpacity={0.7}

                  onPress={handleSignUp}
                >

                  <Text style={styles.signupLink}>
                    Sign Up
                  </Text>

                </TouchableOpacity>

              </View>

            </View>


            {/* ========================================
                FOOTER
            ======================================== */}

            <Text style={styles.footerText}>
              Your digital journey starts here
            </Text>


            <View style={styles.bottomSpace} />

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
};


export default SignInScreen;


// ========================================
// STYLES
// ========================================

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

    shadowOffset: {
      width: 0,

      height: 3,
    },

    shadowOpacity: 0.12,

    shadowRadius: 6,
  },

  backIcon: {
    color: '#111827',

    fontSize: 34,

    fontWeight: '300',

    marginTop: -4,
  },

  header: {
    alignItems: 'center',

    marginBottom: 25,
  },

  title: {
    color: '#111827',

    fontSize: 32,

    lineHeight: 40,

    fontWeight: '800',

    marginBottom: 8,

    textAlign: 'center',
  },

  subtitle: {
    color: '#6B7280',

    fontSize: 15,

    lineHeight: 22,

    width: '100%',

    textAlign: 'center',
  },

  formCard: {
    width: '100%',

    backgroundColor: '#FFFFFF',

    borderRadius: 24,

    padding: 20,

    borderWidth: 1,

    borderColor: '#E5E7EB',

    shadowColor: '#7C3AED',

    shadowOffset: {
      width: 0,

      height: 8,
    },

    shadowOpacity: 0.08,

    shadowRadius: 16,

    elevation: 3,
  },

  inputContainer: {
    width: '100%',

    marginBottom: 19,
  },

  label: {
    color: '#111827',

    fontSize: 14,

    fontWeight: '700',

    marginBottom: 8,
  },

  required: {
    color: '#E5E7EB',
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

  passwordWrapper: {
    width: '100%',

    height: 54,

    backgroundColor: '#F9FAFB',

    borderWidth: 1,

    borderColor: '#E5E7EB',

    borderRadius: 13,

    flexDirection: 'row',

    alignItems: 'center',
  },

  passwordInput: {
    flex: 1,

    height: 54,

    paddingHorizontal: 15,

    color: '#111827',

    fontSize: 15,
  },

  eyeButton: {
    minHeight: 54,

    paddingHorizontal: 14,

    alignItems: 'center',

    justifyContent: 'center',
  },

  eyeText: {
    color: '#7C3AED',

    fontSize: 11,

    fontWeight: '800',
  },

  helperText: {
    color: '#9CA3AF',

    fontSize: 11,

    marginTop: 6,

    lineHeight: 16,
  },

  errorText: {
    color: '#EF4444',

    fontSize: 12,

    marginTop: 6,

    marginLeft: 3,

    lineHeight: 17,
  },

  successBox: {
    backgroundColor: '#ECFDF5',

    borderColor: '#10B981',

    borderWidth: 1,

    borderRadius: 12,

    paddingVertical: 12,

    paddingHorizontal: 14,

    marginBottom: 16,
  },

  successText: {
    color: '#047857',

    fontSize: 14,

    fontWeight: '600',

    textAlign: 'center',
  },

  forgotButton: {
    alignSelf: 'flex-end',

    marginTop: -5,

    marginBottom: 18,
  },

  forgotText: {
    color: '#7C3AED',

    fontSize: 13,

    fontWeight: '700',
  },

  signInButton: {
    width: '100%',

    height: 56,

    backgroundColor: '#7C3AED',

    borderRadius: 15,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    elevation: 5,

    shadowColor: '#7C3AED',

    shadowOffset: {
      width: 0,

      height: 5,
    },

    shadowOpacity: 0.25,

    shadowRadius: 10,
  },

  buttonDisabled: {
    opacity: 0.7,
  },

  signInButtonText: {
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

  signupContainer: {
    flexDirection: 'row',

    justifyContent: 'center',

    alignItems: 'center',

    flexWrap: 'wrap',

    marginTop: 22,
  },

  signupText: {
    color: '#6B7280',

    fontSize: 13,
  },

  signupLink: {
    color: '#7C3AED',

    fontSize: 13,

    fontWeight: '800',

    marginLeft: 5,
  },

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

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  googleButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 6,
  },
  googleIcon: {
    marginRight: 10,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: 0.2,
  },

});