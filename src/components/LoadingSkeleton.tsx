import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions, StyleProp, ViewStyle } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface LoadingSkeletonProps {
  rows?: number;
  columns?: number;
  itemHeight?: number;
  gap?: number;
  padding?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export default function LoadingSkeleton({
  rows = 6,
  columns = 3,
  itemHeight = 90,
  gap = 10,
  padding = 16,
  borderRadius = 14,
  style,
}: LoadingSkeletonProps) {
  const animatedValue = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 0.8,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0.3,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [animatedValue]);

  const totalGap = gap * (columns - 1);
  const totalPadding = padding * 2;
  const itemWidth = (SCREEN_WIDTH - totalPadding - totalGap) / columns;

  const items = Array.from({ length: rows * columns });

  return (
    <View style={[styles.container, { padding }, style]}>
      <View style={[styles.grid, { gap }]}>
        {items.map((_, i) => (
          <Animated.View
            key={`skeleton-${i}`}
            style={[
              styles.item,
              {
                width: itemWidth,
                height: itemHeight,
                borderRadius,
                opacity: animatedValue,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  item: {
    backgroundColor: '#E2E8F0',
  },
});
