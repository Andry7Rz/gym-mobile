import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check, X } from 'lucide-react-native';
import { AVATAR_CATALOG } from '../../constants/avatars';
import { useThemeColors } from '../../store/theme.store';
import { UserAvatar } from '../ui/UserAvatar';

type Props = {
  visible: boolean;
  currentAvatarId: string | null;
  firstName?: string | null;
  lastName?: string | null;
  isSaving: boolean;
  errorMessage?: string | null;
  onSelect: (avatarId: string | null) => void;
  onClose: () => void;
};

type AvatarOption = {
  id: string | null;
  label: string;
};

const OPTIONS: AvatarOption[] = [
  { id: null, label: 'Iniciales' },
  ...AVATAR_CATALOG.map((item) => ({ id: item.id, label: item.label })),
];

export function AvatarPickerModal({
  visible,
  currentAvatarId,
  firstName,
  lastName,
  isSaving,
  errorMessage,
  onSelect,
  onClose,
}: Props) {
  const themeColors = useThemeColors();
  const [pendingId, setPendingId] = useState<string | null | undefined>(undefined);

  const handleChoose = (id: string | null) => {
    if (isSaving) return;
    Haptics.selectionAsync().catch(() => undefined);
    if (id === currentAvatarId) {
      onClose();
      return;
    }
    setPendingId(id);
    onSelect(id);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/55">
        <Pressable className="flex-1" onPress={onClose} />

        <View className="max-h-[82%] rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-4 dark:border-dark-border dark:bg-dark-card">
          <View className="mb-4 self-center h-1.5 w-11 rounded-full bg-border dark:bg-dark-border" />

          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                Elige tu avatar
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">
                Selecciona un estilo deportivo o usa tus iniciales.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar selector de avatares"
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>

          {errorMessage ? (
            <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
              <Text className="text-xs font-medium text-danger">{errorMessage}</Text>
            </View>
          ) : null}

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="flex-row flex-wrap justify-between gap-y-3 pb-2">
              {OPTIONS.map((option) => {
                const isSelected = currentAvatarId === option.id;
                const isLoadingThis = isSaving && pendingId === option.id;

                return (
                  <Pressable
                    key={option.id ?? 'initials'}
                    accessibilityRole="button"
                    accessibilityLabel={`Avatar ${option.label}`}
                    disabled={isSaving}
                    onPress={() => handleChoose(option.id)}
                    style={{ width: '31.5%' }}
                    className={`items-center gap-2 rounded-2xl border px-2 py-3.5 active:scale-[0.97] ${
                      isSelected
                        ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                        : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                    }`}
                  >
                    <View className="relative">
                      <UserAvatar
                        size={54}
                        avatarId={option.id}
                        firstName={firstName}
                        lastName={lastName}
                      />
                      {isLoadingThis ? (
                        <View className="absolute inset-0 items-center justify-center rounded-full bg-black/35">
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        </View>
                      ) : isSelected ? (
                        <View className="absolute -bottom-0.5 -right-0.5 h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-accent dark:border-dark-card dark:bg-dark-accent">
                          <Check size={11} color="#FFFFFF" strokeWidth={3} />
                        </View>
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={1}
                      className={`text-xs font-semibold ${
                        isSelected
                          ? 'text-accent dark:text-dark-accent'
                          : 'text-primary dark:text-dark-primary'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
