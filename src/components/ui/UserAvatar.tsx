import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { getAvatarById } from '../../constants/avatars';
import { useAuthStore } from '../../store/auth.store';
import { useThemeColors, useThemeStore } from '../../store/theme.store';

type UserAvatarProps = {
  size?: number;
  avatarId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
};

function computeInitials(
  firstName?: string | null,
  lastName?: string | null,
  fullName?: string | null,
): string {
  const first = firstName?.trim() ?? '';
  const last = lastName?.trim() ?? '';
  if (first || last) {
    const a = first[0] ?? '';
    const b = last[0] ?? (first.length > 1 ? first[1] : '');
    return `${a}${b}`.toUpperCase() || 'U';
  }
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'U';
}

export function UserAvatar({
  size = 40,
  avatarId,
  firstName,
  lastName,
  fullName,
}: UserAvatarProps) {
  const mode = useThemeStore((s) => s.mode);
  const themeColors = useThemeColors();
  const preset = getAvatarById(avatarId);

  if (preset) {
    const Icon = preset.icon;
    const bg = mode === 'dark' ? preset.bgDark : preset.bgLight;
    const fg = mode === 'dark' ? preset.fgDark : preset.fgLight;
    const ring = mode === 'dark' ? preset.ringDark : preset.ringLight;

    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor: ring,
          borderWidth: 1.5,
        }}
        className="items-center justify-center"
      >
        <Icon size={Math.round(size * 0.46)} color={fg} strokeWidth={2.2} />
      </View>
    );
  }

  const initials = computeInitials(firstName, lastName, fullName);
  const bgFallback = mode === 'dark' ? 'rgba(249, 115, 22, 0.18)' : 'rgba(234, 88, 12, 0.12)';
  const ringFallback = mode === 'dark' ? 'rgba(249, 115, 22, 0.4)' : 'rgba(234, 88, 12, 0.3)';

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bgFallback,
        borderColor: ringFallback,
        borderWidth: 1.5,
      }}
      className="items-center justify-center"
    >
      <Text
        style={{
          fontSize: Math.max(12, Math.round(size * 0.36)),
          color: themeColors.accent,
        }}
        className="font-bold tracking-tight"
      >
        {initials}
      </Text>
    </View>
  );
}

/** Hueco de 44x44 que reserva el sitio del círculo de perfil flotante en las cabeceras. */
export function ProfileCornerSpacer() {
  return <View className="h-11 w-11" />;
}

export function ProfileCornerButton({
  href,
}: {
  href?: '/(client)/profile' | '/(trainer)/profile' | '/(admin)/profile';
} = {}) {
  const user = useAuthStore((s) => s.user);
  const targetHref =
    href ??
    (user?.role_code === 'ADM'
      ? '/(admin)/profile'
      : user?.role_code === 'TRN'
        ? '/(trainer)/profile'
        : '/(client)/profile');

  const handlePress = () => {
    Haptics.selectionAsync().catch(() => undefined);
    router.push(targetHref);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir mi perfil"
      hitSlop={6}
      onPress={handlePress}
      className="h-11 w-11 items-center justify-center rounded-full active:scale-95 active:opacity-80"
    >
      <UserAvatar
        size={40}
        avatarId={user?.avatar_id}
        firstName={user?.first_name}
        lastName={user?.last_name}
      />
    </Pressable>
  );
}
