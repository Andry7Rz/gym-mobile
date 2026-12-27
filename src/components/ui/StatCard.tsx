import { ReactNode } from 'react';
import { Text, View } from 'react-native';

type Props = {
  label: string;
  value: string;
  icon: ReactNode;
  hint?: string;
};

export function StatCard({ label, value, icon, hint }: Props) {
  return (
    <View className="flex-1 gap-3 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
        {icon}
      </View>
      <View className="gap-0.5">
        <Text
          style={{ fontVariant: ['tabular-nums'] }}
          className="text-3xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
        >
          {value}
        </Text>
        <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          {label}
        </Text>
        {hint ? (
          <Text className="text-xs text-secondary dark:text-dark-secondary">{hint}</Text>
        ) : null}
      </View>
    </View>
  );
}
