import { Text, View } from 'react-native';

type Tone = 'success' | 'warning' | 'danger' | 'accent' | 'neutral';

type Props = {
  label: string;
  tone?: Tone;
};

const toneStyles: Record<Tone, { box: string; text: string }> = {
  success: {
    box: 'border-success/40 bg-success/10',
    text: 'text-success',
  },
  warning: {
    box: 'border-warning/40 bg-warning/10',
    text: 'text-warning',
  },
  danger: {
    box: 'border-danger/40 bg-danger/10',
    text: 'text-danger',
  },
  accent: {
    box: 'border-accent/40 bg-accent/10 dark:border-dark-accent/40 dark:bg-dark-accent/10',
    text: 'text-accent dark:text-dark-accent',
  },
  neutral: {
    box: 'border-border bg-background dark:border-dark-border dark:bg-dark-background',
    text: 'text-secondary dark:text-dark-secondary',
  },
};

export function Badge({ label, tone = 'neutral' }: Props) {
  const s = toneStyles[tone];
  return (
    <View className={`self-start rounded-md border px-2.5 py-1 ${s.box}`}>
      <Text className={`text-xs font-semibold ${s.text}`}>{label}</Text>
    </View>
  );
}
