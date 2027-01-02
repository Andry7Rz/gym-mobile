import { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';

type SheetProps = {
  visible: boolean;
  title: string;
  subtitle?: string;
  headerLeft?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

/** Bottom sheet reutilizable para fichas y formularios del panel admin. */
export function AdminSheet({
  visible,
  title,
  subtitle,
  headerLeft,
  onClose,
  children,
  footer,
}: SheetProps) {
  const themeColors = useThemeColors();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/55"
      >
        <Pressable className="flex-1" onPress={onClose} />

        <View className="max-h-[90%] rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-4 dark:border-dark-border dark:bg-dark-card">
          <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-3">
              {headerLeft}
              <View className="flex-1 gap-0.5">
                <Text
                  numberOfLines={1}
                  className="text-lg font-bold text-primary dark:text-dark-primary"
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    numberOfLines={1}
                    className="text-xs text-secondary dark:text-dark-secondary"
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>

          {footer ? <View className="pt-3">{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function InfoRow({
  label,
  value,
  tabular = false,
}: {
  label: string;
  value: string;
  tabular?: boolean;
}) {
  return (
    <View className="min-h-[44px] flex-row items-center justify-between gap-4 border-b border-border/60 py-2.5 dark:border-dark-border/60">
      <Text className="text-sm text-secondary dark:text-dark-secondary">{label}</Text>
      <Text
        numberOfLines={2}
        style={tabular ? { fontVariant: ['tabular-nums'] } : undefined}
        className="max-w-[62%] text-right text-sm font-semibold text-primary dark:text-dark-primary"
      >
        {value}
      </Text>
    </View>
  );
}
