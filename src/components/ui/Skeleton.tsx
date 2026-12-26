import { useEffect, useState } from 'react';
import { Animated, DimensionValue, View } from 'react-native';

type Props = { width?: DimensionValue; height?: number; className?: string };

export function Skeleton({ width = '100%', height = 16, className = '' }: Props) {
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={{ opacity, width, height }}>
      <View className={`flex-1 rounded-md bg-border dark:bg-dark-border ${className}`} />
    </Animated.View>
  );
}
