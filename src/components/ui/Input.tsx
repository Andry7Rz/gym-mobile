import { ComponentRef, Ref, useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';

export type TextInputHandle = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  label?: string;
  error?: string;
  helperText?: string;
  isPassword?: boolean;
  suffix?: string;
  inputRef?: Ref<TextInputHandle>;
};

export function Input({
  label,
  error,
  helperText,
  isPassword = false,
  suffix,
  inputRef,
  secureTextEntry,
  multiline,
  onFocus,
  onBlur,
  className = '',
  ...rest
}: Props) {
  const themeColors = useThemeColors();
  const [hidden, setHidden] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const shouldHide = isPassword ? hidden : secureTextEntry;

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur: NonNullable<TextInputProps['onBlur']> = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const borderClass = error
    ? 'border-danger'
    : isFocused
      ? 'border-accent dark:border-dark-accent'
      : 'border-border dark:border-dark-border';

  return (
    <View className="gap-1.5">
      {label ? (
        <Text className="text-sm font-semibold text-primary dark:text-dark-primary">{label}</Text>
      ) : null}
      <View
        className={`min-h-[56px] flex-row items-center rounded-2xl border-[1.5px] bg-card dark:bg-dark-card ${borderClass}`}
      >
        <TextInput
          ref={inputRef}
          placeholderTextColor={themeColors.textSecondary}
          selectionColor={themeColors.accent}
          secureTextEntry={shouldHide}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={`flex-1 px-4 text-base text-primary dark:text-dark-primary ${
            multiline ? 'min-h-[108px] py-3.5' : 'min-h-[56px]'
          } ${className}`}
          {...rest}
        />
        {suffix ? (
          <View className="pr-4">
            <Text className="text-sm font-semibold text-secondary dark:text-dark-secondary">
              {suffix}
            </Text>
          </View>
        ) : null}
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            onPress={() => setHidden((prev) => !prev)}
            className="min-h-[52px] min-w-[48px] items-center justify-center pr-1"
            hitSlop={4}
          >
            {hidden ? (
              <Eye size={20} color={themeColors.textSecondary} />
            ) : (
              <EyeOff size={20} color={themeColors.textSecondary} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text className="text-xs font-medium text-danger">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-secondary dark:text-dark-secondary">{helperText}</Text>
      ) : null}
    </View>
  );
}
