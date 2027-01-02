import { Text, View } from 'react-native';
import { useFontScaleMultiplier } from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { GymLabMark } from '../auth/AthleticHeroIllustration';

type Props = {
  title: string;
  subtitle?: string;
};

/** Encabezado sobrio de marca para pantallas de autenticación. */
export function AuthBanner({ title, subtitle }: Props) {
  const themeColors = useThemeColors();
  const fontScale = useFontScaleMultiplier();

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2.5">
        <GymLabMark size={32} />
        <Text
          style={{ letterSpacing: -0.3 }}
          className="text-base font-extrabold text-primary dark:text-dark-primary"
        >
          GymLab
        </Text>
      </View>

      <View className="gap-1.5">
        <Text
          style={{
            fontSize: Math.round(28 * fontScale),
            lineHeight: Math.round(34 * fontScale),
            letterSpacing: -0.5,
            color: themeColors.textPrimary,
          }}
          className="font-extrabold"
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontSize: Math.round(15 * fontScale),
              lineHeight: Math.round(22 * fontScale),
              color: themeColors.textSecondary,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
