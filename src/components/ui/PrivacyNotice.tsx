import { Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';

export function PrivacyNotice() {
  const themeColors = useThemeColors();

  return (
    <View className="flex-row items-center justify-center gap-1.5 pb-1">
      <Lock size={12} color={themeColors.textSecondary} />
      <Text className="text-xs text-secondary dark:text-dark-secondary">
        Tus datos son privados y están protegidos.
      </Text>
    </View>
  );
}
