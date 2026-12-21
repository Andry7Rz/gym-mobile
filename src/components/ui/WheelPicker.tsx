import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';

export interface WheelOption<T extends string | number> {
  label: string;
  value: T;
}

type Props<T extends string | number> = {
  options: ReadonlyArray<WheelOption<T>>;
  value: T;
  onChange: (value: T) => void;
  itemHeight?: number;
  label?: string;
  tabular?: boolean;
  className?: string;
};

const VISIBLE_ITEMS = 3;

export function WheelPicker<T extends string | number>({
  options,
  value,
  onChange,
  itemHeight = 44,
  label,
  tabular = true,
  className = '',
}: Props<T>) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const initialIndex = useMemo(() => {
    const idx = options.findIndex((item) => item.value === value);
    return idx >= 0 ? idx : 0;
  }, [options, value]);

  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const activeIndexRef = useRef<number>(initialIndex);
  const lastEmittedRef = useRef<T>(value);
  const didInitScrollRef = useRef<boolean>(false);
  const isDraggingRef = useRef<boolean>(false);
  const momentumStartedRef = useRef<boolean>(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearSettleTimer();
  }, [clearSettleTimer]);

  const handleLayout = useCallback(() => {
    if (didInitScrollRef.current) return;
    didInitScrollRef.current = true;
    scrollRef.current?.scrollTo({
      y: initialIndex * itemHeight,
      animated: false,
    });
  }, [initialIndex, itemHeight]);

  // Clamp only if options shrink below the current index (e.g. switching month from 31 to 28 days)
  useEffect(() => {
    if (options.length === 0 || isDraggingRef.current) return;
    if (activeIndexRef.current >= options.length) {
      const clamped = options.length - 1;
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      scrollRef.current?.scrollTo({
        y: clamped * itemHeight,
        animated: false,
      });
      const nextVal = options[clamped].value;
      if (nextVal !== lastEmittedRef.current) {
        lastEmittedRef.current = nextVal;
        onChange(nextVal);
      }
    }
  }, [itemHeight, onChange, options]);

  const commitFromOffset = useCallback(
    (offsetY: number) => {
      if (options.length === 0) return;
      const clamped = Math.max(0, Math.min(options.length - 1, Math.round(offsetY / itemHeight)));
      if (clamped !== activeIndexRef.current) {
        activeIndexRef.current = clamped;
        setActiveIndex(clamped);
      }
      const nextVal = options[clamped].value;
      if (nextVal !== lastEmittedRef.current) {
        lastEmittedRef.current = nextVal;
        onChange(nextVal);
      }
    },
    [itemHeight, onChange, options],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (options.length === 0) return;
      const offsetY = event.nativeEvent.contentOffset.y;
      const clamped = Math.max(0, Math.min(options.length - 1, Math.round(offsetY / itemHeight)));
      if (clamped !== activeIndexRef.current) {
        activeIndexRef.current = clamped;
        setActiveIndex(clamped);
        Haptics.selectionAsync().catch(() => undefined);
      }
    },
    [itemHeight, options.length],
  );

  const handleScrollBeginDrag = useCallback(() => {
    clearSettleTimer();
    isDraggingRef.current = true;
    momentumStartedRef.current = false;
  }, [clearSettleTimer]);

  const handleMomentumScrollBegin = useCallback(() => {
    clearSettleTimer();
    momentumStartedRef.current = true;
  }, [clearSettleTimer]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      clearSettleTimer();
      isDraggingRef.current = false;
      momentumStartedRef.current = false;
      commitFromOffset(event.nativeEvent.contentOffset.y);
    },
    [clearSettleTimer, commitFromOffset],
  );

  const handleScrollEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      clearSettleTimer();
      settleTimerRef.current = setTimeout(() => {
        if (!momentumStartedRef.current) {
          isDraggingRef.current = false;
          commitFromOffset(offsetY);
        }
      }, 80);
    },
    [clearSettleTimer, commitFromOffset],
  );

  const handlePressItem = useCallback(
    (index: number) => {
      if (options.length === 0) return;
      clearSettleTimer();
      const clamped = Math.max(0, Math.min(options.length - 1, index));
      scrollRef.current?.scrollTo({
        y: clamped * itemHeight,
        animated: true,
      });
      if (clamped !== activeIndexRef.current) {
        activeIndexRef.current = clamped;
        setActiveIndex(clamped);
        Haptics.selectionAsync().catch(() => undefined);
      }
      const nextVal = options[clamped].value;
      if (nextVal !== lastEmittedRef.current) {
        lastEmittedRef.current = nextVal;
        onChange(nextVal);
      }
    },
    [clearSettleTimer, itemHeight, onChange, options],
  );

  const containerHeight = itemHeight * VISIBLE_ITEMS;

  return (
    <View className={`flex-1 ${className}`}>
      {label ? (
        <Text className="mb-1.5 text-center text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          {label}
        </Text>
      ) : null}

      <View
        onLayout={handleLayout}
        style={{ height: containerHeight }}
        className="relative overflow-hidden rounded-2xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
      >
        <View
          pointerEvents="none"
          style={{ top: itemHeight, height: itemHeight }}
          className="absolute left-1.5 right-1.5 rounded-xl border border-accent/25 bg-accent/10 dark:border-dark-accent/25 dark:bg-dark-accent/15"
        />

        <ScrollView
          ref={scrollRef}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={itemHeight}
          decelerationRate="fast"
          bounces={false}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onScrollBeginDrag={handleScrollBeginDrag}
          onScrollEndDrag={handleScrollEndDrag}
          onMomentumScrollBegin={handleMomentumScrollBegin}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          contentContainerStyle={{ paddingVertical: itemHeight }}
        >
          {options.map((item, index) => {
            const isSelected = index === activeIndex;
            return (
              <Pressable
                key={String(item.value)}
                onPress={() => handlePressItem(index)}
                style={{ height: itemHeight }}
                className="items-center justify-center px-1"
              >
                <Text
                  numberOfLines={1}
                  className={
                    isSelected
                      ? 'text-lg font-bold tracking-tight text-primary dark:text-dark-primary'
                      : 'text-base font-medium text-secondary/45 dark:text-dark-secondary/40'
                  }
                  style={tabular ? { fontVariant: ['tabular-nums'] } : undefined}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}
