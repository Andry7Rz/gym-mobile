import { Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../../theme/colors';

type Props = TextInputProps & {
  label?: string;
  error?: string;
};

export function Input({ label, error, ...rest }: Props) {
  return (
    <View className="gap-1.5">
      {label ? <Text className="text-sm text-secondary">{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accent}
        className={`min-h-[48px] rounded-lg border bg-card px-3 text-base text-primary ${error ? 'border-danger' : 'border-border'}`}
        {...rest}
      />
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
