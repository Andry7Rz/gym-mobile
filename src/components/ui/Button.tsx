import { ActivityIndicator, Pressable, PressableProps, Text } from 'react-native';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
};

const containerStyles: Record<Variant, string> = {
  primary: 'bg-accent',
  secondary: 'bg-card border border-border',
  danger: 'bg-danger',
};

const textStyles: Record<Variant, string> = {
  primary: 'text-background',
  secondary: 'text-primary',
  danger: 'text-primary',
};

export function Button({ title, variant = 'primary', loading = false, disabled, ...rest }: Props) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      className={`min-h-[48px] flex-row items-center justify-center rounded-lg px-4 active:opacity-80 ${containerStyles[variant]} ${isDisabled ? 'opacity-50' : ''}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#0A0C10' : '#F8FAFC'} />
      ) : (
        <Text className={`text-base font-semibold ${textStyles[variant]}`}>{title}</Text>
      )}
    </Pressable>
  );
}
