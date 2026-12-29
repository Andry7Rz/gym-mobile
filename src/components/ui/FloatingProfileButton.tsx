import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileCornerButton } from './UserAvatar';

type Props = {
  /** Rutas (pestañas principales) donde se muestra el círculo de perfil. */
  visibleOn: readonly string[];
};

/**
 * Círculo de perfil fijo en la esquina superior derecha.
 * Vive en el layout de pestañas, por lo que no se mueve al cambiar de pestaña.
 * Las pantallas reservan su hueco con `ProfileCornerSpacer`.
 */
export function FloatingProfileButton({ visibleOn }: Props) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  if (!visibleOn.includes(pathname)) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + 20, right: 20, zIndex: 50 }}
    >
      <ProfileCornerButton />
    </View>
  );
}
