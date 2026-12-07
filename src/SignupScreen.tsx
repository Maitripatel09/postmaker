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
} from 'react-native';

import {
  Controller,
  useForm,
} from 'react-hook-form';

import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from './AppNavigator';

// Connects this screen to the backend
import { signup } from './api/auth';


/* =====================================================
   TYPES
===================================================== */

type Props = NativeStackScreenProps<
  RootStackParamList,
  'SignUp'
>;

type SignupForm = {
  name: string;
  email: string;
  password: string;
};

type Message = {
  type: 'success' | 'error';
  text: string;
} | null;


/* =====================================================
   SCREEN
===================================================== */

const SignupScreen = ({ navigation }: Props) => {

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);


  /* ===================================================
     FORM
  =================================================== */

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },

    mode: 'onBlur',
  });


  /* ===================================================
     SUBMIT (calls the backend)
  =================================================== */

  const onSubmit = async (data: SignupForm) => {
    setMessage(null);
    setLoading(true);

    try {
      const result = await signup(
        data.name.trim(),
        data.email.trim(),
        data.password,
      );

      console.log('Signup success:', result);

      setMessage({
        type: 'success',
        text: 'Account created successfully! Redirecting to Sign In...',
      });

      setTimeout(() => {
        navigation.navigate('SignIn');
      }, 1500);
    } catch (err: any) {
      const text =
        err.response?.data?.message ||
        err.message ||
        'Signup failed';

      setMessage({
        type: 'error',
        text,
      });
    } finally {
      setLoading(false);
    }
  };


  /* ===================================================
     SIGNUP BUTTON
  =================================================== */

  const handleSignupPress = () => {
    handleSubmit(onSubmit)();
  };


  /* ===================================================
     BACK BUTTON
     ALWAYS GO TO HOME
  =================================================== */

  const handleBack = () => {
    navigation.navigate('Home');
  };


  /* ===================================================
     UI
  =================================================== */

  return (
    <SafeAreaView style={styles.container}>

      {/* =================================================
          STATUS BAR
      ================================================= */}

      <StatusBar barStyle="dark-content" />


      {/* =================================================
          BACKGROUND CIRCLES
      ================================================= */}

      <View style={styles.circleOne} />

      <View style={styles.circleTwo} />


      {/* =================================================
          FIXED BACK BUTTON
      ================================================= */}

      <View style={styles.fixedHeader}>

        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.7}
          onPress={handleBack}
          hitSlop={{
            top: 10,
            bottom: 10,
            left: 10,
            right: 10,
          }}>

          <Text style={styles.backIcon}>
            ‹
          </Text>

        </TouchableOpacity>

      </View>


      {/* =================================================
          KEYBOARD
      ================================================= */}

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : 'height'
        }
        keyboardVerticalOffset={20}>


        {/* =================================================
            SCROLL VIEW
        ================================================= */}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContainer}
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
          alwaysBounceVertical={true}>

          {/* =================================================
              CENTER CONTENT
          ================================================= */}

          <View style={styles.content}>

            {/* =================================================
                TITLE
            ================================================= */}

            <View style={styles.header}>

              <Text style={styles.title}>
                Create Account
              </Text>

              <Text style={styles.subtitle}>
                Create your account to get started
              </Text>

            </View>


            {/* =================================================
                FORM CARD
            ================================================= */}

            <View style={styles.formCard}>


              {/* =================================================
                  NAME
              ================================================= */}

              <View style={styles.inputContainer}>

                <Text style={styles.label}>
                  Full Name
                  <Text style={styles.required}>
                    {' '}*
                  </Text>
                </Text>


                <Controller
                  control={control}
                  name="name"

                  rules={{

                    required:
                      'Full name is required',

                    minLength: {
                      value: 2,

                      message:
                        'Name must be at least 2 characters',
                    },

                    pattern: {
                      value: /^[A-Za-z ]+$/,

                      message:
                        'Name can contain only letters',
                    },

                  }}

                  render={({
                    field: {
                      onChange,
                      onBlur,
                      value,
                    },
                  }) => (

                    <View
                      style={[
                        styles.inputWrapper,

                        errors.name &&
                        styles.inputError,
                      ]}>

                      <TextInput
                        style={styles.input}

                        placeholder="Enter your full name"

                        placeholderTextColor="#9CA3AF"

                        value={value}

                        onChangeText={onChange}

                        onBlur={onBlur}

                        autoCapitalize="words"

                        keyboardType="default"

                        returnKeyType="next"
                      />

                    </View>

                  )}
                />


                {errors.name && (

                  <Text style={styles.errorText}>
                    {errors.name.message}
                  </Text>

                )}

              </View>


              {/* =================================================
                  EMAIL
              ================================================= */}

              <View style={styles.inputContainer}>

                <Text style={styles.label}>
                  Email

                  <Text style={styles.required}>
                    {' '}*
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

                    <View
                      style={[
                        styles.inputWrapper,

                        errors.email &&
                        styles.inputError,
                      ]}>

                      <TextInput
                        style={styles.input}

                        placeholder="Enter your email"

                        placeholderTextColor="#9CA3AF"

                        value={value}

                        onChangeText={onChange}

                        onBlur={onBlur}

                        autoCapitalize="none"

                        keyboardType="email-address"

                        autoCorrect={false}

                        returnKeyType="next"
                      />

                    </View>

                  )}
                />


                {errors.email && (

                  <Text style={styles.errorText}>
                    {errors.email.message}
                  </Text>

                )}

              </View>


              {/* =================================================
                  PASSWORD
              ================================================= */}

              <View style={styles.inputContainer}>

                <Text style={styles.label}>
                  Password

                  <Text style={styles.required}>
                    {' '}*
                  </Text>

                </Text>


                <Controller
                  control={control}
                  name="password"

                  rules={{

                    required:
                      'Password is required',

                    pattern: {
                      value: /^[0-9]+$/,

                      message:
                        'Password must contain numbers only',
                    },

                    minLength: {
                      value: 6,

                      message:
                        'Password must be exactly 6 digits',
                    },

                    maxLength: {
                      value: 6,

                      message:
                        'Password must be exactly 6 digits',
                    },

                  }}

                  render={({
                    field: {
                      onChange,
                      onBlur,
                      value,
                    },
                  }) => (

                    <View
                      style={[
                        styles.passwordWrapper,

                        errors.password &&
                        styles.inputError,
                      ]}>

                      <TextInput
                        style={styles.passwordInput}

                        placeholder="Enter 6 digit password"

                        placeholderTextColor="#9CA3AF"

                        value={value}

                        onChangeText={onChange}

                        onBlur={onBlur}

                        secureTextEntry={
                          !showPassword
                        }

                        keyboardType="number-pad"

                        maxLength={6}

                        returnKeyType="done"
                      />


                      <TouchableOpacity
                        style={styles.showButton}

                        activeOpacity={0.7}

                        onPress={() =>
                          setShowPassword(
                            !showPassword,
                          )
                        }>

                        <Text style={styles.showText}>
                          {showPassword
                            ? 'Hide'
                            : 'Show'}
                        </Text>

                      </TouchableOpacity>

                    </View>

                  )}
                />


                <Text style={styles.helperText}>
                  Password must contain exactly 6 numbers.
                </Text>


                {errors.password && (

                  <Text style={styles.errorText}>
                    {errors.password.message}
                  </Text>

                )}

              </View>


              {/* =================================================
                  SERVER MESSAGE (success or error)
              ================================================= */}

              {message && (

                <View
                  style={[
                    styles.messageBox,

                    message.type === 'success'
                      ? styles.successBox
                      : styles.errorBox,
                  ]}>

                  <Text
                    style={[
                      styles.messageText,

                      message.type === 'success'
                        ? styles.successText
                        : styles.errorMessageText,
                    ]}>
                    {message.text}
                  </Text>

                </View>

              )}


              {/* =================================================
                  CREATE ACCOUNT BUTTON
              ================================================= */}

              <TouchableOpacity
                testID="signup-submit-button"
                style={[
                  styles.signupButton,

                  loading &&
                  styles.signupButtonDisabled,
                ]}
                activeOpacity={0.8}
                disabled={loading}
                onPress={handleSignupPress}>

                <Text style={styles.signupText}>
                  {loading
                    ? 'Creating Account...'
                    : 'Create Account'}
                </Text>

                {!loading && (
                  <Text style={styles.buttonArrow}>
                    →
                  </Text>
                )}

              </TouchableOpacity>


              {/* =================================================
                  SIGN IN
              ================================================= */}

              <View style={styles.loginContainer}>

                <Text style={styles.loginText}>
                  Already have an account?
                </Text>


                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() =>
                    navigation.navigate('SignIn')
                  }>

                  <Text style={styles.loginLink}>
                    Sign In
                  </Text>

                </TouchableOpacity>

              </View>

            </View>


            {/* =================================================
                FOOTER
            ================================================= */}

            <Text style={styles.footerText}>
              Your information is safe and secure.
            </Text>


            <View style={styles.bottomSpace} />

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
};


export default SignupScreen;


/* =====================================================
   STYLES
===================================================== */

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

    justifyContent: 'center',
  },

  circleOne: {
    position: 'absolute',

    width: 260,

    height: 260,

    borderRadius: 130,

    backgroundColor: '#8B5CF6',

    opacity: 0.1,

    top: -100,

    right: -100,
  },

  circleTwo: {
    position: 'absolute',

    width: 180,

    height: 180,

    borderRadius: 90,

    backgroundColor: '#2563EB',

    opacity: 0.07,

    bottom: 80,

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

    backgroundColor: '#FFFFFF',

    alignItems: 'center',

    justifyContent: 'center',

    elevation: 5,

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

    textAlign: 'center',

    marginBottom: 8,
  },

  subtitle: {
    color: '#6B7280',

    fontSize: 15,

    lineHeight: 22,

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
    color: '#EF4444',
  },

  inputWrapper: {
    width: '100%',

    minHeight: 54,

    backgroundColor: '#F9FAFB',

    borderWidth: 1,

    borderColor: '#E5E7EB',

    borderRadius: 13,

    flexDirection: 'row',

    alignItems: 'center',
  },

  input: {
    flex: 1,

    minHeight: 54,

    paddingHorizontal: 15,

    paddingVertical: 10,

    color: '#111827',

    fontSize: 15,
  },

  passwordWrapper: {
    width: '100%',

    minHeight: 54,

    backgroundColor: '#F9FAFB',

    borderWidth: 1,

    borderColor: '#E5E7EB',

    borderRadius: 13,

    flexDirection: 'row',

    alignItems: 'center',
  },

  passwordInput: {
    flex: 1,

    minHeight: 54,

    paddingHorizontal: 15,

    paddingVertical: 10,

    color: '#111827',

    fontSize: 15,
  },

  showButton: {
    minHeight: 54,

    paddingHorizontal: 15,

    alignItems: 'center',

    justifyContent: 'center',
  },

  showText: {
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

    marginTop: 6,

    marginLeft: 3,

    lineHeight: 17,
  },

  helperText: {
    color: '#9CA3AF',

    fontSize: 11,

    marginTop: 6,

    lineHeight: 16,
  },

  messageBox: {
    borderRadius: 12,

    borderWidth: 1,

    paddingVertical: 12,

    paddingHorizontal: 14,

    marginBottom: 16,
  },

  successBox: {
    backgroundColor: '#ECFDF5',

    borderColor: '#10B981',
  },

  errorBox: {
    backgroundColor: '#FEF2F2',

    borderColor: '#EF4444',
  },

  messageText: {
    fontSize: 14,

    fontWeight: '600',

    textAlign: 'center',
  },

  successText: {
    color: '#047857',
  },

  errorMessageText: {
    color: '#B91C1C',
  },

  signupButton: {
    width: '100%',

    minHeight: 56,

    backgroundColor: '#7C3AED',

    borderRadius: 15,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    marginTop: 5,

    elevation: 5,

    shadowColor: '#7C3AED',

    shadowOffset: {
      width: 0,

      height: 5,
    },

    shadowOpacity: 0.25,

    shadowRadius: 10,
  },

  signupButtonDisabled: {
    opacity: 0.7,
  },

  signupText: {
    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '800',
  },

  buttonArrow: {
    color: '#FFFFFF',

    fontSize: 23,

    marginLeft: 10,
  },

  loginContainer: {
    flexDirection: 'row',

    justifyContent: 'center',

    alignItems: 'center',

    flexWrap: 'wrap',

    marginTop: 22,
  },

  loginText: {
    color: '#6B7280',

    fontSize: 13,
  },

  loginLink: {
    color: '#7C3AED',

    fontSize: 13,

    fontWeight: '800',

    marginLeft: 5,
  },

  footerText: {
    color: '#9CA3AF',

    textAlign: 'center',

    fontSize: 10,

    lineHeight: 16,

    marginTop: 20,

    paddingHorizontal: 20,
  },

  bottomSpace: {
    height: 30,
  },

});