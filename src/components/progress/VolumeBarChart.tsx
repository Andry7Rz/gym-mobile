import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { VolumeBySessionPoint } from '../../api/analytics.api';
import { formatKg, formatShortDate } from './progress.utils';

interface VolumeBarChartProps {
  data: VolumeBySessionPoint[];
}

const MAX_BAR_HEIGHT = 128;
const MIN_BAR_HEIGHT = 18;

export function VolumeBarChart({ data }: VolumeBarChartProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (data.length === 0) return null;

  const selected =
    data.find((item) => item.session_id === selectedId) ?? data[data.length - 1];

  const maxVolume = Math.max(...data.map((d) => d.volume_kg), 0);
  const needsScroll = data.length > 7;

  const detailParts: string[] = [
    selected.label || formatShortDate(selected.date),
    selected.volume_kg > 0 ? formatKg(selected.volume_kg) : 'Peso corporal',
  ];
  if (selected.duration_minutes && selected.duration_minutes > 0) {
    detailParts.push(`${Math.round(selected.duration_minutes)} min`);
  }
  if (selected.rpe && selected.rpe > 0) {
    detailParts.push(`RPE ${selected.rpe}`);
  }

  const renderBars = () =>
    data.map((point) => {
      const isSelected = point.session_id === selected.session_id;
      const ratio = maxVolume > 0 ? point.volume_kg / maxVolume : 0;
      const barHeight =
        point.volume_kg > 0
          ? Math.max(MIN_BAR_HEIGHT, Math.round(ratio * MAX_BAR_HEIGHT))
          : MIN_BAR_HEIGHT;

      return (
        <Pressable
          key={point.session_id}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={`Sesión ${point.label || formatShortDate(point.date)}, ${formatKg(point.volume_kg)}`}
          onPress={() => {
            void Haptics.selectionAsync();
            setSelectedId(point.session_id);
          }}
          className={`items-center justify-end ${needsScroll ? 'w-12' : 'flex-1'}`}
        >
          <View
            className="w-full items-center justify-end"
            style={{ height: MAX_BAR_HEIGHT + 8 }}
          >
            <View
              className={`w-7 rounded-t-lg rounded-b-sm ${
                isSelected
                  ? 'bg-accent dark:bg-dark-accent'
                  : 'bg-border dark:bg-dark-border'
              }`}
              style={{ height: barHeight }}
            />
          </View>

          <Text
            numberOfLines={1}
            className={`mt-2 text-[11px] font-semibold ${
              isSelected
                ? 'text-accent dark:text-dark-accent'
                : 'text-secondary dark:text-dark-secondary'
            }`}
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {point.label || formatShortDate(point.date)}
          </Text>
        </Pressable>
      );
    });

  return (
    <View className="gap-3">
      <View className="gap-0.5">
        <Text className="text-lg font-bold text-primary dark:text-dark-primary">
          Peso levantado por sesión
        </Text>
        <Text className="text-xs text-secondary dark:text-dark-secondary">
          Toca una barra para ver el detalle de ese día.
        </Text>
      </View>

      <View className="rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
        {/* Selected Session Detail Line */}
        <View className="mb-4 rounded-xl border border-border/70 bg-background px-3.5 py-2.5 dark:border-dark-border/70 dark:bg-dark-background">
          <Text
            numberOfLines={1}
            className="text-sm font-bold text-primary dark:text-dark-primary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {detailParts.join(' · ')}
          </Text>
        </View>

        {/* Native Bars */}
        {needsScroll ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}
          >
            {renderBars()}
          </ScrollView>
        ) : (
          <View className="flex-row items-end justify-between gap-2">
            {renderBars()}
          </View>
        )}
      </View>
    </View>
  );
}
