import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check, MessageSquare, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { extractApiErrorMessage } from '../../api/client';
import { useReviewSession } from '../../api/trainer.api';
import { useThemeColors } from '../../store/theme.store';

const QUICK_FEEDBACK_CHIPS = [
  '¡Excelente sesión!',
  'Buen ritmo, subamos peso la próxima',
  'Cuidemos la técnica y el descanso',
] as const;

const MAX_FEEDBACK_LENGTH = 1000;
const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

interface ReviewSessionModalProps {
  visible: boolean;
  sessionId: number | null;
  clientName?: string;
  sessionSubtitle?: string;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

interface ReviewSessionSheetProps {
  sessionId: number;
  clientName?: string;
  sessionSubtitle?: string;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  onPendingChange: (pending: boolean) => void;
}

function ReviewSessionSheet({
  sessionId,
  clientName,
  sessionSubtitle,
  onClose,
  onSuccess,
  onPendingChange,
}: ReviewSessionSheetProps) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const reviewMutation = useReviewSession();

  const [feedback, setFeedback] = useState('');
  const [sendToChat, setSendToChat] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleClose = () => {
    if (reviewMutation.isPending) return;
    onClose();
  };

  const handleSelectChip = (chip: string) => {
    Haptics.selectionAsync().catch(() => undefined);
    setFeedback(chip);
  };

  const handleSubmit = () => {
    if (reviewMutation.isPending) return;
    setErrorMessage(null);
    onPendingChange(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    const trimmed = feedback.trim();

    reviewMutation.mutate(
      {
        sessionId,
        feedback: trimmed.length > 0 ? trimmed : null,
        send_to_chat: trimmed.length > 0 ? sendToChat : false,
      },
      {
        onSuccess: (res) => {
          onPendingChange(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          onClose();
          onSuccess?.(
            res.chat_message
              ? 'Revisión guardada y enviada al chat del alumno.'
              : res.message || 'Sesión marcada como revisada.',
          );
        },
        onError: (err) => {
          onPendingChange(false);
          setErrorMessage(extractApiErrorMessage(err));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 justify-end bg-black/55"
    >
      <Pressable className="flex-1" onPress={handleClose} />

      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        className="max-h-[88%] rounded-t-3xl border-t border-border bg-card px-5 pt-4 dark:border-dark-border dark:bg-dark-card"
      >
        <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

        {/* Header */}
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-0.5">
            <Text className="text-lg font-bold tracking-tight text-primary dark:text-dark-primary">
              Revisar entrenamiento
            </Text>
            {clientName || sessionSubtitle ? (
              <Text
                numberOfLines={1}
                className="text-xs text-secondary dark:text-dark-secondary"
              >
                {[clientName, sessionSubtitle].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de revisión"
            disabled={reviewMutation.isPending}
            onPress={handleClose}
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
          >
            <X size={18} color={c.textPrimary} />
          </Pressable>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-4 pb-2"
        >
          {errorMessage ? (
            <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
              <Text className="text-xs font-medium text-danger">{errorMessage}</Text>
            </View>
          ) : null}

          {/* Quick chips */}
          <View className="gap-2">
            <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Respuestas rápidas
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {QUICK_FEEDBACK_CHIPS.map((chip) => {
                const selected = feedback.trim() === chip;
                return (
                  <Pressable
                    key={chip}
                    accessibilityRole="button"
                    disabled={reviewMutation.isPending}
                    onPress={() => handleSelectChip(chip)}
                    className={`min-h-[36px] justify-center rounded-xl border px-3 py-1.5 active:opacity-80 ${
                      selected
                        ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                        : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        selected
                          ? 'text-accent dark:text-dark-accent'
                          : 'text-primary dark:text-dark-primary'
                      }`}
                    >
                      {chip}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Feedback input */}
          <View className="gap-1.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Feedback para el alumno
              </Text>
              <Text
                style={TAB_NUM}
                className="text-[11px] font-medium text-secondary dark:text-dark-secondary"
              >
                {feedback.length}/{MAX_FEEDBACK_LENGTH}
              </Text>
            </View>
            <TextInput
              value={feedback}
              onChangeText={setFeedback}
              placeholder="Escribe observaciones de técnica, cargas o recuperación..."
              placeholderTextColor={c.textSecondary}
              multiline
              maxLength={MAX_FEEDBACK_LENGTH}
              editable={!reviewMutation.isPending}
              textAlignVertical="top"
              className="min-h-[108px] rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-5 text-primary dark:border-dark-border dark:bg-dark-background dark:text-dark-primary"
            />
          </View>

          {/* Switch: send to chat */}
          <View className="flex-row items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-3 dark:border-dark-border dark:bg-dark-background">
            <View className="flex-1 flex-row items-center gap-2.5">
              <View className="h-8 w-8 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
                <MessageSquare size={15} color={c.accent} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Enviar también al chat del alumno
                </Text>
                <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                  {feedback.trim().length > 0
                    ? 'Se creará un mensaje directo en su conversación'
                    : 'Añade un comentario para enviarlo por chat'}
                </Text>
              </View>
            </View>
            <Switch
              value={sendToChat}
              onValueChange={(val) => {
                Haptics.selectionAsync().catch(() => undefined);
                setSendToChat(val);
              }}
              disabled={reviewMutation.isPending}
              trackColor={{ false: c.border, true: c.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Primary CTA */}
          <Pressable
            accessibilityRole="button"
            disabled={reviewMutation.isPending}
            onPress={handleSubmit}
            className={`mt-1 min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl bg-accent px-4 active:scale-[0.99] active:opacity-90 dark:bg-dark-accent ${
              reviewMutation.isPending ? 'opacity-70' : ''
            }`}
          >
            {reviewMutation.isPending ? (
              <ActivityIndicator size="small" color={c.accentForeground} />
            ) : (
              <>
                <Check size={18} color={c.accentForeground} strokeWidth={2.5} />
                <Text
                  style={{ color: c.accentForeground }}
                  className="text-base font-bold tracking-tight"
                >
                  Guardar revisión
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export function ReviewSessionModal({
  visible,
  sessionId,
  clientName,
  sessionSubtitle,
  onClose,
  onSuccess,
}: ReviewSessionModalProps) {
  const [isPending, setIsPending] = useState(false);

  return (
    <Modal
      visible={visible && sessionId !== null}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!isPending) onClose();
      }}
    >
      {visible && sessionId !== null ? (
        <ReviewSessionSheet
          key={sessionId}
          sessionId={sessionId}
          clientName={clientName}
          sessionSubtitle={sessionSubtitle}
          onClose={onClose}
          onSuccess={onSuccess}
          onPendingChange={setIsPending}
        />
      ) : null}
    </Modal>
  );
}
