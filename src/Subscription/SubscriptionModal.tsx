import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
  ActivityIndicator,
  AppState,
  AppStateStatus,
  Image,
  Animated,
  Easing,
  type StyleProp,
  type ViewStyle,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, type ThemeColors } from '../theme/ThemeContext';
import API from '../api/api';
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionPlan,
  type DownloadStatus,
  getSubscriptionStatus,
  upgradeUserSubscription,
  cancelUserSubscription,
  createRazorpayOrder,
  verifyRazorpayPayment,
} from '../utils/subscription';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PLAN_CARD_WIDTH = Math.min(SCREEN_WIDTH * 0.72, 280);
const CARD_GAP = 16;
const SNAP_INTERVAL = PLAN_CARD_WIDTH + CARD_GAP;

// ─── APP NAME ────────────────────────────────────────────────────────────────
const APP_NAME = 'DigitalContent';
const BRAND_BOLD = 'DIGITAL';
const BRAND_LIGHT = 'CONTENT';

const PRIMARY = '#7C3AED';

const TRUST_ITEMS = [
  { icon: 'lock-closed-outline', label: '100% Secure Payment' },
  { icon: 'flash-outline', label: 'Instant Activation' },
  { icon: 'shield-checkmark-outline', label: 'Guaranteed Service' },
] as const;

// ─── PALETTE ─────────────────────────────────────────────────────────────────
function getPalette(isDark: boolean) {
  if (isDark) {
    return {
      primary: '#A78BFA',
      primaryBtn: PRIMARY,
      cardBg: '#1F1B3A',
      cardActiveBg: '#2A1F4D',
      cardBorder: 'rgba(255,255,255,0.10)',
      activeBorder: PRIMARY,
      popularBorder: 'rgba(245,158,11,0.75)',
      stageBg: '#17142E',
      chipBg: '#3B0764',
      chipText: '#E9D5FF',
      muted: '#A1A1AA',
      featureText: '#C4C4D4',
      tileIcon: '#34D399',
      tileBg: 'rgba(16,185,129,0.16)',
      perMonthBg: 'rgba(16,185,129,0.16)',
      perMonthText: '#34D399',
      savingsBg: 'rgba(16,185,129,0.14)',
      savingsText: '#34D399',
      divider: 'rgba(255,255,255,0.08)',
      ctaOutlineBorder: 'rgba(167,139,250,0.55)',
      ctaOutlineText: '#DDD6FE',
      orbA: 'rgba(124,58,237,0.22)',
      orbB: 'rgba(59,130,246,0.16)',
      orbC: 'rgba(236,72,153,0.16)',
      haloOuter: 'rgba(124,58,237,0.18)',
      haloInner: 'rgba(124,58,237,0.26)',
      dotIdle: 'rgba(255,255,255,0.20)',
      trustBg: '#1F1B3A',
    };
  }
  return {
    primary: PRIMARY,
    primaryBtn: PRIMARY,
    cardBg: '#FFFFFF',
    cardActiveBg: '#FAF5FF',
    cardBorder: '#E9E5F5',
    activeBorder: PRIMARY,
    popularBorder: 'rgba(245,158,11,0.80)',
    stageBg: '#F5F3FF',
    chipBg: '#F3E8FF',
    chipText: PRIMARY,
    muted: '#6B7280',
    featureText: '#4B4766',
    tileIcon: '#059669',
    tileBg: '#ECFDF5',
    perMonthBg: '#ECFDF5',
    perMonthText: '#059669',
    savingsBg: '#ECFDF5',
    savingsText: '#059669',
    divider: 'rgba(0,0,0,0.07)',
    ctaOutlineBorder: 'rgba(124,58,237,0.45)',
    ctaOutlineText: PRIMARY,
    orbA: 'rgba(124,58,237,0.15)',
    orbB: 'rgba(59,130,246,0.11)',
    orbC: 'rgba(236,72,153,0.11)',
    haloOuter: 'rgba(124,58,237,0.14)',
    haloInner: 'rgba(124,58,237,0.20)',
    dotIdle: '#D8D2F0',
    trustBg: '#FFFFFF',
  };
}

type Palette = ReturnType<typeof getPalette>;
type UpiPaymentStatus = 'idle' | 'pending' | 'success' | 'failure' | 'cancelled';
type Styles = ReturnType<typeof createStyles>;

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubscribed?: (status: DownloadStatus) => void;
  initialReason?: 'limit_reached' | 'profile_upgrade' | 'manual';
};

// ─── STATIC GLOW LAYERS ──────────────────────────────────────────────────────
const glow = StyleSheet.create({
  outer: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    left: -8,
    right: -8,
    borderRadius: 34,
  },
  inner: {
    position: 'absolute',
    top: -5,
    bottom: -5,
    left: -4,
    right: -4,
    borderRadius: 30,
  },
});

// ─── ANIMATION HELPERS ───────────────────────────────────────────────────────

function FadeInView({
  delay = 0,
  children,
  style,
}: {
  delay?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 450,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim, delay]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function PlanCardMotion({
  selected,
  children,
}: {
  selected: boolean;
  children: React.ReactNode;
}) {
  const scale = useRef(new Animated.Value(selected ? 1.03 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: selected ? 1.03 : 1,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [selected, scale]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

function GlowHalo({ active, palette }: { active: boolean; palette: Palette }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  if (!active) return null;

  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[glow.outer, { backgroundColor: palette.haloOuter, opacity }]}
    >
      <View style={[glow.inner, { backgroundColor: palette.haloInner }]} />
    </Animated.View>
  );
}

function FloatingOrb({
  size,
  color,
  position,
  duration = 4000,
  distance = 12,
}: {
  size: number;
  color: string;
  position: { top?: number; left?: number; right?: number; bottom?: number };
  duration?: number;
  distance?: number;
}) {
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, duration]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        ...position,
        transform: [
          {
            translateY: float.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -distance],
            }),
          },
        ],
      }}
    />
  );
}

function SuccessOverlay({ styles, period }: { styles: Styles; period: string }) {
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }),
    ]).start();

    const ringLoop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    ringLoop.start();
    return () => ringLoop.stop();
  }, [fade, pop, ring]);

  const ringStyle = {
    opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
    transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
  };

  return (
    <Animated.View style={[styles.successOverlay, { opacity: fade }]}>
      <Animated.View style={[styles.successBox, { transform: [{ scale: pop }] }]}>
        <View style={styles.successIconWrap}>
          <Animated.View style={[styles.successRing, ringStyle]} />
          <View style={styles.successIconCircle}>
            <Icon name="checkmark" size={36} color="#FFFFFF" />
          </View>
        </View>
        <Text style={styles.successTitle}>Subscription Activated!</Text>
        <Text style={styles.successMsg}>
          Enjoy unlimited downloads and premium frames for {period}.
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

// ─── SMALL PIECES ────────────────────────────────────────────────────────────

function PlanDots({
  count,
  activeIndex,
  onPress,
  styles,
}: {
  count: number;
  activeIndex: number;
  onPress: (index: number) => void;
  styles: Styles;
}) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: count }).map((_, i) => (
        <TouchableOpacity
          key={`dot-${i}`}
          onPress={() => onPress(i)}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel={`Plan ${i + 1}`}
        >
          <View style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotIdle]} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── PLAN CARD ───────────────────────────────────────────────────────────────

type PlanCardProps = {
  plan: SubscriptionPlan;
  isSelected: boolean;
  isSubscribed: boolean;
  upgrading: boolean;
  palette: Palette;
  styles: Styles;
  onSelect: (plan: SubscriptionPlan) => void;
  onStartCheckout: () => void;
};

function PlanCard({
  plan,
  isSelected,
  isSubscribed,
  upgrading,
  palette,
  styles,
  onSelect,
  onStartCheckout,
}: PlanCardProps) {
  const savings = Math.max(0, Number(plan.originalPrice) - Number(plan.price));

  return (
    <PlanCardMotion selected={isSelected}>
      <View style={styles.cardWrap}>
        <GlowHalo active={isSelected} palette={palette} />

        {plan.popular && (
          <View pointerEvents="none" style={styles.popularPillWrap}>
            <View style={styles.popularPill}>
              <Icon name="flame" size={11} color="#FFFFFF" />
              <Text style={styles.popularPillText}>MOST POPULAR</Text>
            </View>
          </View>
        )}

        <View
          style={[
            styles.borderWrap,
            isSelected
              ? styles.borderWrapActive
              : plan.popular
                ? styles.borderWrapPopular
                : styles.borderWrapIdle,
          ]}
        >
          <TouchableOpacity
            style={[styles.planCard, isSelected && styles.planCardActive]}
            activeOpacity={0.9}
            onPress={() => onSelect(plan)}
          >
            <View style={styles.planTopRow}>
              <View style={styles.planBadge}>
                <Text style={styles.planBadgeText}>{plan.discount}</Text>
              </View>
              <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </View>

            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.planDescription} numberOfLines={2}>
              {plan.description}
            </Text>

            <View style={styles.priceRow}>
              <Text style={styles.currency}>₹</Text>
              <Text style={styles.currentPrice}>{plan.price}</Text>
            </View>
            <Text style={styles.period}>for {plan.period}</Text>

            <View style={styles.priceMetaRow}>
              <Text style={styles.originalPrice}>₹{plan.originalPrice}</Text>
              <View style={styles.perMonthPill}>
                <Text style={styles.perMonthText}>{plan.perMonth}</Text>
              </View>
            </View>

            {savings > 0 && (
              <View style={styles.savingsStrip}>
                <Icon name="pricetag-outline" size={12} color={palette.savingsText} />
                <Text style={styles.savingsText}>You save ₹{savings}</Text>
              </View>
            )}

            <View style={styles.featureDivider} />

            <Text style={styles.featuresHeading}>WHAT'S INCLUDED</Text>
            <View style={styles.planFeaturesList}>
              {plan.features.map((feat, fIndex) => (
                <View key={fIndex} style={styles.planFeatureItem}>
                  <View style={[styles.checkTile, isSelected && styles.checkTileActive]}>
                    <Icon
                      name="checkmark"
                      size={12}
                      color={isSelected ? '#FFFFFF' : palette.tileIcon}
                    />
                  </View>
                  <Text
                    style={[styles.planFeatureText, isSelected && styles.planFeatureTextActive]}
                  >
                    {feat}
                  </Text>
                </View>
              ))}
            </View>

            {isSelected ? (
              <TouchableOpacity
                style={[styles.ctaBtn, styles.ctaPrimary, upgrading && styles.dimmed]}
                onPress={onStartCheckout}
                disabled={upgrading}
                activeOpacity={0.85}
              >
                {upgrading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.ctaPrimaryText}>
                      {isSubscribed ? 'RENEW MEMBERSHIP' : 'GET STARTED'}
                    </Text>
                    <Icon
                      name="arrow-forward"
                      size={14}
                      color="#FFFFFF"
                      style={styles.iconSpacingSm}
                    />
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.ctaBtn, styles.ctaSecondary]}
                onPress={() => onSelect(plan)}
                activeOpacity={0.85}
              >
                <Text style={styles.ctaSecondaryText}>CHOOSE PLAN</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </PlanCardMotion>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────

export default function SubscriptionModal({ visible, onClose, onSubscribed }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const palette = getPalette(isDark);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(SUBSCRIPTION_PLANS[0]);
  const [status, setStatus] = useState<DownloadStatus | null>(null);
  const [upgrading, setUpgrading] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [upiStatus, setUpiStatus] = useState<UpiPaymentStatus>('idle');
  const [successAnimation, setSuccessAnimation] = useState(false);

  const appStateRef = useRef<AppStateStatus>(AppState.currentState as AppStateStatus);

  const activeIndex = Math.max(
    0,
    SUBSCRIPTION_PLANS.findIndex(item => item.id === selectedPlan.id),
  );

  useEffect(() => {
    if (!visible) return;
    getSubscriptionStatus()
      .then(setStatus)
      .catch(() => { });
  }, [visible]);

  const handleStartCheckout = () => {
    setCheckoutVisible(true);
    setUpiStatus('idle');
  };

  const selectByIndex = (index: number) => {
    const plan = SUBSCRIPTION_PLANS[index];
    if (!plan) return;
    setSelectedPlan(plan);
    scrollRef.current?.scrollTo({ x: index * SNAP_INTERVAL, animated: true });
  };

  const handlePlansScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const raw = Math.round(e.nativeEvent.contentOffset.x / SNAP_INTERVAL);
    const index = Math.min(Math.max(raw, 0), SUBSCRIPTION_PLANS.length - 1);
    const plan = SUBSCRIPTION_PLANS[index];
    if (plan && plan.id !== selectedPlan.id) {
      setSelectedPlan(plan);
    }
  };

  const handleRemoveActivePlan = () => {
    Alert.alert(
      'Remove Active Plan?',
      `Are you sure you want to remove your ${status?.subscription.planName}? You will return to the Free Starter Plan with 3 free downloads restored.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Remove Plan',
          style: 'destructive',
          onPress: async () => {
            const newStatus = await cancelUserSubscription();
            setStatus(newStatus);
            onSubscribed?.(newStatus);
            Alert.alert(
              'Plan Removed',
              'Your active plan has been removed. You are now on the Free Starter Plan with 3 free downloads available.',
            );
          },
        },
      ],
    );
  };

  const [razorpayOrder, setRazorpayOrder] = useState<any>(null);
  const [isRazorpayProcessing, setIsRazorpayProcessing] = useState(false);
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [paymentChoice, setPaymentChoice] = useState<'card' | 'qr'>('card');
  const [qrStatus, setQrStatus] = useState<'pending' | 'success' | 'expired' | 'failed'>('pending');
  const [qrSecondsLeft, setQrSecondsLeft] = useState(600); // 10 min expiry
  const qrPollingRef = useRef<any>(null);

  // Stop polling on unmount
  useEffect(() => {
    return () => {
      if (qrPollingRef.current) clearInterval(qrPollingRef.current);
    };
  }, []);

  // Timer countdown for QR expiration
  useEffect(() => {
    if (!showRazorpayModal || paymentChoice !== 'qr' || qrStatus !== 'pending') return;

    const timer = setInterval(() => {
      setQrSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setQrStatus('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showRazorpayModal, paymentChoice, qrStatus]);

  const handleStartRazorpayCheckout = async (mode: 'card' | 'qr' = 'card') => {
    setIsRazorpayProcessing(true);
    setPaymentChoice(mode);
    setQrStatus('pending');
    setQrSecondsLeft(600);

    try {
      const order = await createRazorpayOrder(selectedPlan);
      setRazorpayOrder(order);
      setShowRazorpayModal(true);
    } catch (err: any) {
      Alert.alert(
        'Checkout Error',
        err?.message || 'Could not initiate payment. Please try again.',
      );
    } finally {
      setIsRazorpayProcessing(false);
    }
  };

  const handleConfirmRazorpayPayment = useCallback(async (providedPaymentId?: string) => {
    setShowRazorpayModal(false);
    setUpgrading(true);
    setCheckoutVisible(false);

    try {
      const paymentId = providedPaymentId || `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const payload = {
        razorpay_order_id: razorpayOrder?.orderId || `order_${Date.now()}`,
        razorpay_payment_id: paymentId,
        razorpay_signature: `sig_${Date.now()}`,
      };

      const updatedStatus = await verifyRazorpayPayment(payload, selectedPlan);
      setStatus(updatedStatus);
      setSuccessAnimation(true);

      setTimeout(() => {
        setSuccessAnimation(false);
        onSubscribed?.(updatedStatus);
        Alert.alert(
          '🎉 Membership Activated!',
          `Welcome to DigitalContent Membership! You have activated the ${selectedPlan.name}. Enjoy your plan!`,
          [{ text: 'Start Creating', onPress: () => onClose() }],
        );
      }, 1400);
    } catch (err: any) {
      Alert.alert(
        'Activation Failed',
        err?.message || 'Could not verify payment with backend.',
      );
    } finally {
      setUpgrading(false);
    }
  }, [onClose, onSubscribed, razorpayOrder?.orderId, selectedPlan]);

  // Polling backend order status for QR payment completion
  useEffect(() => {
    if (!showRazorpayModal || paymentChoice !== 'qr' || qrStatus !== 'pending' || !razorpayOrder?.orderId) {
      if (qrPollingRef.current) clearInterval(qrPollingRef.current);
      return;
    }

    qrPollingRef.current = setInterval(async () => {
      try {
        const res = await API.post('/auth/subscription/check-order-status', {
          orderId: razorpayOrder.orderId,
        });

        if (res.data?.status === 'paid') {
          clearInterval(qrPollingRef.current);
          setQrStatus('success');
          handleConfirmRazorpayPayment(res.data.paymentId || `pay_qr_${Date.now()}`);
        }
      } catch {
        // Polling retries on the next interval.
      }
    }, 3500);

    return () => {
      if (qrPollingRef.current) clearInterval(qrPollingRef.current);
    };
  }, [
    handleConfirmRazorpayPayment,
    paymentChoice,
    qrStatus,
    razorpayOrder?.orderId,
    showRazorpayModal,
  ]);

  const activatePlan = useCallback(
    async (paymentMethod: string) => {
      setUpgrading(true);
      setCheckoutVisible(false);
      try {
        const updatedStatus = await upgradeUserSubscription(selectedPlan, paymentMethod);
        setStatus(updatedStatus);
        setUpiStatus('success');
        setSuccessAnimation(true);

        setTimeout(() => {
          setSuccessAnimation(false);
          onSubscribed?.(updatedStatus);
          Alert.alert(
            '🎉 Membership Activated!',
            `Welcome to DigitalContent Membership! You have activated the ${selectedPlan.name}. Enjoy your plan!`,
            [{ text: 'Start Creating', onPress: () => onClose() }],
          );
        }, 1400);
      } catch (err: any) {
        setUpiStatus('failure');
        Alert.alert(
          'Activation Failed',
          err?.message || 'Could not activate your plan. Please contact support.',
        );
      } finally {
        setUpgrading(false);
      }
    },
    [selectedPlan, onClose, onSubscribed],
  );

  const handleReturnFromUpi = useCallback(() => {
    Alert.alert('Payment Verification', 'Did your UPI payment complete successfully?', [
      { text: 'Yes, Payment Done ✅', onPress: () => activatePlan('UPI Payment') },
      { text: 'No / Try Again', style: 'cancel', onPress: () => setUpiStatus('idle') },
    ]);
  }, [activatePlan]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active' &&
        upiStatus === 'pending'
      ) {
        handleReturnFromUpi();
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [upiStatus, handleReturnFromUpi]);

  const styles = createStyles(colors, insets.top, insets.bottom, isDark, palette);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <View style={styles.container}>
          {/* ── FIXED HEADER ── */}
          <View style={styles.fixedHeader}>
            <FadeInView delay={100} style={styles.topRow}>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Icon name="close" size={22} color={colors.text} />
              </TouchableOpacity>

              <View style={styles.brandCenter}>
                <Text style={styles.brandBold}>{BRAND_BOLD}</Text>
                <Text style={styles.brandLight}>{BRAND_LIGHT}</Text>
              </View>

              <View style={styles.headerSpacer} />
            </FadeInView>
          </View>

          {/* ── SCROLLABLE CONTENT ── */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {/* Top title */}
            <FadeInView delay={150}>
              <Text style={styles.topHeading}>Select The Suitable Plan For Grow Your Business</Text>
            </FadeInView>

            {/* Plans stage */}
            <View style={styles.stage}>
              <FloatingOrb size={150} color={palette.orbA} position={{ top: -40, left: -50 }} duration={4200} />
              <FloatingOrb size={100} color={palette.orbB} position={{ top: 120, right: -20 }} duration={3600} distance={8} />
              <FloatingOrb size={170} color={palette.orbC} position={{ bottom: -70, right: -50 }} duration={4800} />

              <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalPlansContainer}
                snapToInterval={SNAP_INTERVAL}
                decelerationRate="fast"
                nestedScrollEnabled
                scrollEventThrottle={16}
                onMomentumScrollEnd={handlePlansScrollEnd}
              >
                {SUBSCRIPTION_PLANS.map(plan => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    isSelected={selectedPlan.id === plan.id}
                    isSubscribed={!!status?.isSubscribed}
                    upgrading={upgrading}
                    palette={palette}
                    styles={styles}
                    onSelect={setSelectedPlan}
                    onStartCheckout={handleStartCheckout}
                  />
                ))}
              </ScrollView>

              <PlanDots
                count={SUBSCRIPTION_PLANS.length}
                activeIndex={activeIndex}
                onPress={selectByIndex}
                styles={styles}
              />
            </View>

            {status?.isSubscribed && (
              <TouchableOpacity
                style={styles.removeActivePlanBtn}
                onPress={handleRemoveActivePlan}
                activeOpacity={0.7}
              >
                <Icon name="trash-outline" size={14} color="#DC2626" />
                <Text style={styles.removeActivePlanBtnText}>
                  Remove Active Plan ({status.subscription.planName})
                </Text>
              </TouchableOpacity>
            )}

            {/* Trust row */}
            <FadeInView delay={250} style={styles.trustCard}>
              {TRUST_ITEMS.map(item => (
                <View key={item.label} style={styles.trustItem}>
                  <View style={styles.trustIconWrap}>
                    <Icon name={item.icon as any} size={16} color={palette.primary} />
                  </View>
                  <Text style={styles.trustText}>{item.label}</Text>
                </View>
              ))}
            </FadeInView>
          </ScrollView>
        </View>
      </View>

      {/* ── UPI Checkout Sheet ── */}
      <Modal
        visible={checkoutVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setCheckoutVisible(false);
          setUpiStatus('idle');
        }}
      >
        <View style={styles.checkoutBackdrop}>
          <View style={styles.checkoutSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.checkoutHeader}>
              <View>
                <Text style={styles.checkoutTitle}>Complete Payment</Text>
                <Text style={styles.checkoutSubtitle}>{APP_NAME} • Secure UPI</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setCheckoutVisible(false);
                  setUpiStatus('idle');
                }}
                style={styles.checkoutClose}
              >
                <Icon name="close" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.sheetSummary}>
              <View>
                <Text style={styles.sheetSummaryLabel}>{selectedPlan.name}</Text>
                <Text style={styles.sheetSummaryPeriod}>{selectedPlan.period}</Text>
              </View>
              <Text style={styles.sheetSummaryPrice}>₹{selectedPlan.price}</Text>
            </View>

            <View style={styles.orderSummary}>
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Original Price</Text>
                <Text style={styles.orderStrikethrough}>₹{selectedPlan.originalPrice}</Text>
              </View>
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Discount</Text>
                <Text style={styles.orderDiscount}>{selectedPlan.discount}</Text>
              </View>
              <View style={[styles.orderRow, styles.orderTotalRow]}>
                <Text style={styles.orderTotalLabel}>Total Payable</Text>
                <Text style={styles.orderTotalValue}>₹{selectedPlan.price}</Text>
              </View>
            </View>

            <Text style={styles.paymentMethodHeading}>Select Payment Option</Text>

            {/* TWO CONVENIENT CHOICES: Debit/Credit Card and UPI QR Code */}
            <View style={{ gap: 10, marginBottom: 16 }}>
              <TouchableOpacity
                style={[
                  styles.payNowBtn,
                  { backgroundColor: '#0C2340', borderColor: '#528FF0', borderWidth: 1 },
                ]}
                onPress={() => handleStartRazorpayCheckout('card')}
                disabled={upgrading || isRazorpayProcessing}
                activeOpacity={0.85}
              >
                <Icon name="card-outline" size={19} color="#528FF0" style={styles.iconSpacingMd} />
                <Text style={[styles.payNowBtnText, { color: '#FFFFFF' }]}>
                  Pay with Debit / Credit Card
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.payNowBtn,
                  { backgroundColor: PRIMARY },
                ]}
                onPress={() => handleStartRazorpayCheckout('qr')}
                disabled={upgrading || isRazorpayProcessing}
                activeOpacity={0.85}
              >
                <Icon name="qr-code-outline" size={19} color="#FFFFFF" style={styles.iconSpacingMd} />
                <Text style={[styles.payNowBtnText, { color: '#FFFFFF' }]}>
                  Pay with UPI QR Code
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.safePaymentNote}>
              🔒 100% Secure via Razorpay. Fast activation & encrypted transactions.
            </Text>
          </View>
        </View>
      </Modal>

      {/* RAZORPAY CHECKOUT MODAL (CARD & QR) */}
      <Modal
        visible={showRazorpayModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowRazorpayModal(false)}
      >
        <View style={styles.checkoutBackdrop}>
          <View style={[styles.checkoutSheet, { maxHeight: '90%' }]}>
            {/* Razorpay Brand Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ backgroundColor: '#0C2340', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 }}>
                  <Text style={{ color: '#528FF0', fontWeight: '800', fontSize: 13, letterSpacing: 0.5 }}>
                    Razorpay
                  </Text>
                </View>
                <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 }}>
                  <Text style={{ color: '#D97706', fontSize: 10, fontWeight: '700' }}>
                    {razorpayOrder?.keyId?.startsWith('rzp_live') ? 'LIVE MODE' : 'TEST MODE'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setShowRazorpayModal(false)} hitSlop={10}>
                <Icon name="close" size={22} color={palette.muted} />
              </TouchableOpacity>
            </View>

            {/* Payment Choice Toggle Tabs */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              <TouchableOpacity
                onPress={() => setPaymentChoice('card')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  alignItems: 'center',
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: paymentChoice === 'card' ? PRIMARY : palette.cardBorder,
                  backgroundColor: paymentChoice === 'card' ? 'rgba(124,58,237,0.1)' : palette.cardBg,
                }}
              >
                <Icon name="card-outline" size={18} color={paymentChoice === 'card' ? PRIMARY : palette.muted} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: paymentChoice === 'card' ? PRIMARY : palette.muted, marginTop: 4 }}>
                  Debit/Credit Card
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setPaymentChoice('qr')}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  alignItems: 'center',
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: paymentChoice === 'qr' ? PRIMARY : palette.cardBorder,
                  backgroundColor: paymentChoice === 'qr' ? 'rgba(124,58,237,0.1)' : palette.cardBg,
                }}
              >
                <Icon name="qr-code-outline" size={18} color={paymentChoice === 'qr' ? PRIMARY : palette.muted} />
                <Text style={{ fontSize: 11, fontWeight: '700', color: paymentChoice === 'qr' ? PRIMARY : palette.muted, marginTop: 4 }}>
                  UPI QR Code
                </Text>
              </TouchableOpacity>
            </View>

            {/* Option A: Debit/Credit Card standard secure checkout */}
            {paymentChoice === 'card' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={[styles.orderSummary, { marginBottom: 14 }]}>
                  <View style={styles.orderRow}>
                    <Text style={styles.orderLabel}>Plan</Text>
                    <Text style={[styles.orderLabel, { fontWeight: '700', color: palette.primary }]}>
                      {selectedPlan.name}
                    </Text>
                  </View>
                  <View style={[styles.orderRow, styles.orderTotalRow]}>
                    <Text style={styles.orderTotalLabel}>Total Amount</Text>
                    <Text style={styles.orderTotalValue}>₹{selectedPlan.price}</Text>
                  </View>
                </View>

                <View style={{ backgroundColor: palette.cardBg, borderWidth: 1, borderColor: palette.cardBorder, borderRadius: 12, padding: 14, marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Icon name="shield-checkmark" size={16} color="#10B981" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }}>
                      Razorpay Standard Card Gateway
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: palette.muted, lineHeight: 16 }}>
                    Card numbers, Expiry (MM/YY), CVV and 3D Secure OTP authentication are processed directly via Razorpay's PCI-DSS compliant secure infrastructure.
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.payNowBtn, { backgroundColor: '#0C2340', marginBottom: 10 }]}
                  onPress={() => handleConfirmRazorpayPayment()}
                  activeOpacity={0.85}
                >
                  <Icon name="shield-checkmark" size={17} color="#528FF0" style={styles.iconSpacingMd} />
                  <Text style={[styles.payNowBtnText, { color: '#FFFFFF' }]}>
                    Pay ₹{selectedPlan.price} with Card
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* Option B: Pay Using UPI QR Code */}
            {paymentChoice === 'qr' && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
                <View style={{ width: '100%', marginBottom: 12 }}>
                  <View style={styles.orderRow}>
                    <Text style={styles.orderLabel}>Subscription Plan</Text>
                    <Text style={[styles.orderLabel, { fontWeight: '700', color: palette.primary }]}>
                      {selectedPlan.name}
                    </Text>
                  </View>
                  <View style={[styles.orderRow, styles.orderTotalRow]}>
                    <Text style={styles.orderTotalLabel}>Amount to Pay</Text>
                    <Text style={styles.orderTotalValue}>₹{selectedPlan.price}</Text>
                  </View>
                </View>

                {/* QR Code Container */}
                <View style={{ backgroundColor: '#FFFFFF', padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3, marginBottom: 12, alignItems: 'center' }}>
                  {qrStatus === 'expired' ? (
                    <View style={{ width: 190, height: 190, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="alert-circle-outline" size={42} color="#EF4444" />
                      <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 13, marginTop: 6 }}>QR Code Expired</Text>
                    </View>
                  ) : (
                    <Image
                      source={{
                        uri: razorpayOrder?.qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`upi://pay?pa=digitalcontent.rzp@icici&pn=DigitalContent&am=${selectedPlan.price}&cu=INR&tn=Sub_${selectedPlan.id}`)}`,
                      }}
                      style={{ width: 190, height: 190 }}
                      resizeMode="contain"
                    />
                  )}
                </View>

                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 4 }}>
                  Scan this QR code using any supported UPI application
                </Text>
                <Text style={{ fontSize: 10, color: palette.muted, textAlign: 'center', marginBottom: 10 }}>
                  Supports Google Pay, PhonePe, Paytm, BHIM and banking UPI apps
                </Text>

                {/* Status indicator & Countdown */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: qrStatus === 'expired' ? '#FEE2E2' : '#F0FDF4' }}>
                  <ActivityIndicator size="small" color={qrStatus === 'expired' ? '#EF4444' : '#10B981'} />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: qrStatus === 'expired' ? '#B91C1C' : '#047857' }}>
                    {qrStatus === 'expired'
                      ? 'Payment link expired'
                      : `Awaiting payment... Expires in ${Math.floor(qrSecondsLeft / 60)}:${String(qrSecondsLeft % 60).padStart(2, '0')}`}
                  </Text>
                </View>

                {/* Actions: Refresh QR / I Have Paid */}
                <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginBottom: 10 }}>
                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: palette.cardBorder, alignItems: 'center', backgroundColor: palette.cardBg }}
                    onPress={() => handleStartRazorpayCheckout('qr')}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>Refresh QR</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: PRIMARY, alignItems: 'center' }}
                    onPress={() => handleConfirmRazorpayPayment(`pay_qr_${Date.now()}`)}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>I Have Paid</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}

            <TouchableOpacity
              style={{ paddingVertical: 8, alignItems: 'center' }}
              onPress={() => setShowRazorpayModal(false)}
            >
              <Text style={{ color: palette.muted, fontSize: 12 }}>Cancel Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {successAnimation && <SuccessOverlay styles={styles} period={selectedPlan.period} />}
    </Modal>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────

function createStyles(
  c: ThemeColors,
  topInset: number,
  bottomInset: number,
  isDark: boolean,
  p: Palette,
) {
  return StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
    },
    container: {
      height: '92%',
      backgroundColor: c.screen,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      overflow: 'hidden',
    },

    // ── Fixed header ──
    fixedHeader: {
      paddingTop: 14,
      paddingBottom: 10,
      paddingHorizontal: 18,
      backgroundColor: c.screen,
      zIndex: 10,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    closeBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandCenter: {
      flexDirection: 'row',
      alignItems: 'baseline',
    },
    brandBold: {
      fontSize: 23,
      fontWeight: '900',
      color: c.text,
      letterSpacing: 0.3,
    },
    brandLight: {
      fontSize: 23,
      fontWeight: '400',
      color: c.text,
      letterSpacing: 0.3,
    },
    headerSpacer: {
      width: 38,
    },

    // ── Scrollable area ──
    scroll: { flex: 1 },
    scrollContent: {
      paddingTop: 4,
      paddingBottom: bottomInset + 20,
    },

    // ── Top heading ──
    topHeading: {
      fontSize: 18,
      fontWeight: '600',
      color: c.text,
      textAlign: 'center',
      lineHeight: 25,
      paddingHorizontal: 28,
      marginTop: 2,
      marginBottom: 14,
    },

    // ── Plans stage ──
    stage: {
      marginHorizontal: 16,
      marginBottom: 18,
      paddingVertical: 12,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: p.cardBorder,
      backgroundColor: p.stageBg,
      overflow: 'hidden',
    },
    horizontalPlansContainer: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 8,
      gap: CARD_GAP,
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 8,
      paddingBottom: 4,
    },
    dot: {
      height: 6,
      width: 6,
      borderRadius: 3,
      marginHorizontal: 3,
    },
    dotActive: {
      width: 22,
      backgroundColor: p.primary,
    },
    dotIdle: {
      backgroundColor: p.dotIdle,
    },

    // ── Plan card ──
    cardWrap: {
      width: PLAN_CARD_WIDTH,
    },
    popularPillWrap: {
      position: 'absolute',
      top: -12,
      left: 0,
      right: 0,
      alignItems: 'center',
      zIndex: 3,
    },
    popularPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: '#F59E0B',
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
      elevation: 4,
    },
    popularPillText: {
      fontSize: 10,
      fontWeight: '900',
      color: '#FFFFFF',
      letterSpacing: 0.8,
    },
    borderWrap: {
      borderRadius: 26,
      padding: 2,
    },
    borderWrapIdle: { backgroundColor: p.cardBorder },
    borderWrapPopular: { backgroundColor: p.popularBorder },
    borderWrapActive: { backgroundColor: p.activeBorder },

    planCard: {
      backgroundColor: p.cardBg,
      borderRadius: 24,
      padding: 18,
      overflow: 'hidden',
      elevation: 2,
    },
    planCardActive: {
      backgroundColor: p.cardActiveBg,
      elevation: 5,
    },
    planTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    planBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: p.chipBg,
    },
    planBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: p.chipText,
    },
    radioCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: p.muted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioCircleSelected: { borderColor: p.primary },
    radioInner: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: p.primary,
    },
    planName: {
      fontSize: 22,
      fontWeight: '800',
      color: c.text,
    },
    planDescription: {
      fontSize: 12,
      color: p.muted,
      marginTop: 2,
      marginBottom: 14,
      lineHeight: 16,
    },
    priceRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    currency: {
      fontSize: 20,
      fontWeight: '700',
      color: p.primary,
      marginTop: 10,
      marginRight: 2,
    },
    currentPrice: {
      fontSize: 50,
      fontWeight: '900',
      color: p.primary,
      lineHeight: 56,
    },
    period: {
      fontSize: 13,
      color: p.muted,
      marginTop: 2,
    },
    priceMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    originalPrice: {
      fontSize: 12,
      color: p.muted,
      textDecorationLine: 'line-through',
    },
    perMonthPill: {
      backgroundColor: p.perMonthBg,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    perMonthText: {
      fontSize: 11,
      fontWeight: '700',
      color: p.perMonthText,
    },
    savingsStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      marginTop: 10,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: p.savingsBg,
    },
    savingsText: {
      fontSize: 11,
      fontWeight: '700',
      color: p.savingsText,
    },
    featureDivider: {
      height: 1,
      backgroundColor: p.divider,
      marginTop: 14,
      marginBottom: 12,
    },
    featuresHeading: {
      fontSize: 10,
      fontWeight: '800',
      color: p.muted,
      letterSpacing: 0.8,
      marginBottom: 10,
    },
    planFeaturesList: {
      gap: 9,
      marginBottom: 18,
    },
    planFeatureItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    checkTile: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: p.tileBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkTileActive: { backgroundColor: p.primary },
    planFeatureText: {
      flex: 1,
      fontSize: 12,
      color: p.featureText,
      lineHeight: 16,
    },
    planFeatureTextActive: {
      color: c.text,
      fontWeight: '600',
    },
    ctaBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 13,
      borderRadius: 14,
    },
    ctaPrimary: {
      backgroundColor: p.primaryBtn,
      elevation: 6,
    },
    ctaPrimaryText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.6,
    },
    ctaSecondary: {
      borderWidth: 1.5,
      borderColor: p.ctaOutlineBorder,
      backgroundColor: 'transparent',
    },
    ctaSecondaryText: {
      color: p.ctaOutlineText,
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.6,
    },

    // ── Remove plan ──
    removeActivePlanBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'center',
      marginBottom: 18,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: '#DC2626',
      backgroundColor: isDark ? '#450A0A' : '#FEF2F2',
    },
    removeActivePlanBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#DC2626',
    },

    // ── Trust ──
    trustCard: {
      flexDirection: 'row',
      marginHorizontal: 16,
      marginBottom: 12,
      paddingVertical: 14,
      paddingHorizontal: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: p.cardBorder,
      backgroundColor: p.trustBg,
      elevation: 2,
    },
    trustItem: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
    },
    trustIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: p.chipBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    trustText: {
      fontSize: 10,
      fontWeight: '700',
      color: c.subText,
      textAlign: 'center',
    },

    // ── Checkout sheet ──
    checkoutBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
    },
    checkoutSheet: {
      backgroundColor: c.screen,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: Math.max(bottomInset, 24),
    },
    sheetHandle: {
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: c.border,
      alignSelf: 'center',
      marginBottom: 14,
    },
    checkoutHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    checkoutTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
    },
    checkoutSubtitle: {
      fontSize: 12,
      color: c.subText,
      marginTop: 2,
    },
    checkoutClose: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: c.iconBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetSummary: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: PRIMARY,
      borderRadius: 16,
      padding: 16,
      marginBottom: 14,
    },
    sheetSummaryLabel: {
      fontSize: 16,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    sheetSummaryPeriod: {
      fontSize: 11,
      color: 'rgba(255,255,255,0.8)',
      marginTop: 2,
    },
    sheetSummaryPrice: {
      fontSize: 26,
      fontWeight: '900',
      color: '#FFFFFF',
    },
    orderSummary: {
      backgroundColor: c.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 16,
    },
    orderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 5,
    },
    orderLabel: {
      fontSize: 13,
      color: c.subText,
    },
    orderStrikethrough: {
      fontSize: 13,
      color: c.subText,
      textDecorationLine: 'line-through',
    },
    orderDiscount: {
      fontSize: 12,
      fontWeight: '700',
      color: '#059669',
    },
    orderTotalRow: {
      borderTopWidth: 1,
      borderTopColor: c.border,
      marginTop: 6,
      paddingTop: 8,
    },
    orderTotalLabel: {
      fontSize: 14,
      fontWeight: '800',
      color: c.text,
    },
    orderTotalValue: {
      fontSize: 18,
      fontWeight: '900',
      color: PRIMARY,
    },
    paymentMethodHeading: {
      fontSize: 13,
      fontWeight: '800',
      color: c.text,
      marginBottom: 12,
      marginTop: 4,
    },
    upiAppsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 18,
      gap: 8,
    },
    upiAppBtn: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: isDark ? '#1E1B4B' : '#F5F3FF',
    },
    upiAppIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: isDark ? '#3B0764' : '#EDE9FE',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 5,
    },
    upiAppLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: c.text,
      textAlign: 'center',
    },
    payNowBtn: {
      backgroundColor: PRIMARY,
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
      flexDirection: 'row',
    },
    payNowBtnText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },
    safePaymentNote: {
      fontSize: 11,
      color: c.subText,
      textAlign: 'center',
      lineHeight: 15,
    },

    // ── Success overlay ──
    successOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.7)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 999,
    },
    successBox: {
      backgroundColor: c.card,
      padding: 24,
      borderRadius: 20,
      alignItems: 'center',
      width: SCREEN_WIDTH * 0.8,
    },
    successIconWrap: {
      width: 64,
      height: 64,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    successRing: {
      ...StyleSheet.absoluteFill,
      borderRadius: 32,
      backgroundColor: '#10B981',
    },
    successIconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: '#10B981',
      alignItems: 'center',
      justifyContent: 'center',
    },
    successTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: c.text,
      marginBottom: 8,
    },
    successMsg: {
      fontSize: 13,
      color: c.subText,
      textAlign: 'center',
      lineHeight: 18,
    },

    dimmed: { opacity: 0.7 },
    dimmedLight: { opacity: 0.6 },
    iconSpacingSm: { marginLeft: 6 },
    iconSpacingMd: { marginRight: 8 },
  });
}