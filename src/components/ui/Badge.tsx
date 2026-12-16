import { Text, View } from 'react-native';

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

type Props = {
  label: string;
  tone?: Tone;
};

const toneStyles: Record<Tone, { box: string; text: string }> = {
  success: { box: 'border-success bg-success/10', text: 'text-success' },
  warning: { box: 'border-warning bg-warning/10', text: 'text-warning' },
  danger: { box: 'border-danger bg-danger/10', text: 'text-danger' },
  neutral: { box: 'border-border bg-card', text: 'text-secondary' },
};

export function Badge({ label, tone = 'neutral' }: Props) {
  const s = toneStyles[tone];
  return (
    <View className={`self-start rounded-md border px-2.5 py-1 ${s.box}`}>
      <Text className={`text-xs font-semibold ${s.text}`}>{label}</Text>
    </View>
  );
}
