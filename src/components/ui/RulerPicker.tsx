import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  ListRenderItemInfo,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';

type Props = {
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  unit?: string;
  tickSpacing?: number;
  label?: string;
};

export function RulerPicker({
  min,
  max,
  value,
  onChange,
  unit = 'cm',
  tickSpacing = 12,
  label,
}: Props) {
  const listRef = useRef<FlatList<number>>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  const values = useMemo(() => {
    const length = Math.max(1, max - min + 1);
    return Array.from({ length }, (_, index) => min + index);
  }, [max, min]);

  const initialValue = Math.max(min, Math.min(max, Math.round(value)));
  const [displayValue, setDisplayValue] = useState<number>(initialValue);
  const displayValueRef = useRef<number>(initialValue);
  const lastEmittedRef = useRef<number>(initialValue);
  const didInitScrollRef = useRef<boolean>(false);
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

  const sidePadding = useMemo(
    () => (containerWidth > 0 ? Math.max(0, (containerWidth - tickSpacing) / 2) : 0),
    [containerWidth, tickSpacing],
  );

  // Position scroll ONCE on initial layout — never fight user gestures
  useEffect(() => {
    if (containerWidth > 0 && !didInitScrollRef.current) {
      didInitScrollRef.current = true;
      const initialIndex = displayValueRef.current - min;
      listRef.current?.scrollToOffset({
        offset: initialIndex * tickSpacing,
        animated: false,
      });
    }
  }, [containerWidth, min, tickSpacing]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && containerWidth === 0) {
      setContainerWidth(nextWidth);
    }
  }, [containerWidth]);

  const computeValueFromOffset = useCallback(
    (offsetX: number) => {
      const rawIndex = Math.round(offsetX / tickSpacing);
      const clampedIndex = Math.max(0, Math.min(values.length - 1, rawIndex));
      return min + clampedIndex;
    },
    [min, tickSpacing, values.length],
  );

  const commitFromOffset = useCallback(
    (offsetX: number) => {
      const nextVal = computeValueFromOffset(offsetX);
      if (nextVal !== displayValueRef.current) {
        displayValueRef.current = nextVal;
        setDisplayValue(nextVal);
      }
      if (nextVal !== lastEmittedRef.current) {
        lastEmittedRef.current = nextVal;
        onChange(nextVal);
      }
    },
    [computeValueFromOffset, onChange],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextVal = computeValueFromOffset(event.nativeEvent.contentOffset.x);
      if (nextVal !== displayValueRef.current) {
        displayValueRef.current = nextVal;
        setDisplayValue(nextVal);
        Haptics.selectionAsync().catch(() => undefined);
      }
    },
    [computeValueFromOffset],
  );

  const handleScrollBeginDrag = useCallback(() => {
    clearSettleTimer();
    momentumStartedRef.current = false;
  }, [clearSettleTimer]);

  const handleMomentumScrollBegin = useCallback(() => {
    clearSettleTimer();
    momentumStartedRef.current = true;
  }, [clearSettleTimer]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      clearSettleTimer();
      momentumStartedRef.current = false;
      commitFromOffset(event.nativeEvent.contentOffset.x);
    },
    [clearSettleTimer, commitFromOffset],
  );

  const handleScrollEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      clearSettleTimer();
      settleTimerRef.current = setTimeout(() => {
        if (!momentumStartedRef.current) {
          commitFromOffset(offsetX);
        }
      }, 80);
    },
    [clearSettleTimer, commitFromOffset],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<number> | null | undefined, index: number) => ({
      length: tickSpacing,
      offset: tickSpacing * index,
      index,
    }),
    [tickSpacing],
  );

  const renderTick = useCallback(
    ({ item }: ListRenderItemInfo<number>) => {
      const isMajor = item % 10 === 0;
      const isMedium = !isMajor && item % 5 === 0;

      return (
        <View style={{ width: tickSpacing }} className="items-center">
          <View className="h-12 items-center justify-end">
            <View
              className={
                isMajor
                  ? 'h-11 w-[2px] rounded-full bg-primary/70 dark:bg-dark-primary/70'
                  : isMedium
                    ? 'h-7 w-[1.5px] rounded-full bg-secondary/60 dark:bg-dark-secondary/60'
                    : 'h-4 w-[1px] rounded-full bg-border dark:bg-dark-border'
              }
            />
          </View>
          <View className="mt-2 h-4 items-center justify-center">
            {isMajor ? (
              <Text
                className="w-10 text-center text-[11px] font-medium text-secondary dark:text-dark-secondary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {item}
              </Text>
            ) : null}
          </View>
        </View>
      );
    },
    [tickSpacing],
  );

  return (
    <View className="gap-4">
      <View className="items-center gap-1">
        {label ? (
          <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
            {label}
          </Text>
        ) : null}
        <View className="flex-row items-baseline gap-1.5">
          <Text
            className="text-5xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {displayValue}
          </Text>
          <Text className="text-xl font-semibold text-secondary dark:text-dark-secondary">
            {unit}
          </Text>
        </View>
      </View>

      <View
        onLayout={handleLayout}
        className="relative overflow-hidden rounded-2xl border border-border bg-card py-5 dark:border-dark-border dark:bg-dark-card"
      >
        <View
          pointerEvents="none"
          style={{ left: '50%', marginLeft: -1.5 }}
          className="absolute top-3 z-10 items-center"
        >
          <View className="h-2 w-2 rounded-full bg-accent dark:bg-dark-accent" />
          <View className="h-12 w-[3px] rounded-full bg-accent dark:bg-dark-accent" />
        </View>

        {containerWidth > 0 ? (
          <FlatList
            ref={listRef}
            horizontal
            data={values}
            keyExtractor={(item) => String(item)}
            renderItem={renderTick}
            getItemLayout={getItemLayout}
            showsHorizontalScrollIndicator={false}
            snapToInterval={tickSpacing}
            decelerationRate="fast"
            bounces={false}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onScrollBeginDrag={handleScrollBeginDrag}
            onScrollEndDrag={handleScrollEndDrag}
            onMomentumScrollBegin={handleMomentumScrollBegin}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            contentContainerStyle={{ paddingHorizontal: sidePadding }}
          />
        ) : (
          <View className="h-20" />
        )}
      </View>
    </View>
  );
}
