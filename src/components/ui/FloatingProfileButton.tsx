import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderCornerActions } from './UserAvatar';

type Props = {
  /** Rutas (pestañas principales) donde se muestran los botones de configuración y perfil. */
  visibleOn: readonly string[];
};

/**
 * Acciones fijas en la esquina superior derecha (Configuración + Perfil).
 * Viven en el layout de pestañas, por lo que no se mueven al cambiar de pestaña.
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
      <HeaderCornerActions />
    </View>
  );
}
