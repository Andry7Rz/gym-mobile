import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../theme/colors';

/** Opciones compartidas de la barra de pestañas (cliente y entrenador). */
export function getTabScreenOptions(c: ThemeColors) {
  return {
    headerShown: false,
    tabBarActiveTintColor: c.accent,
    tabBarInactiveTintColor: c.textSecondary,
    tabBarStyle: {
      backgroundColor: c.card,
      borderTopColor: c.border,
      borderTopWidth: 1,
      height: Platform.OS === 'ios' ? 88 : 70,
      paddingBottom: Platform.OS === 'ios' ? 28 : 10,
      paddingTop: 8,
      elevation: 0,
    },
    tabBarLabelStyle: {
      fontSize: 11,
      fontWeight: '700' as const,
      letterSpacing: 0.2,
    },
    sceneStyle: { backgroundColor: c.background },
  };
}

export const tabHaptics = {
  tabPress: () => {
    Haptics.selectionAsync().catch(() => undefined);
  },
};
