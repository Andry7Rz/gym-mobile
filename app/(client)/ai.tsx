import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowUp,
  CalendarCheck,
  Dumbbell,
  LucideIcon,
  Sparkles,
  Target,
  Trash2,
  Utensils,
  Wand2,
} from 'lucide-react-native';
import {
  AiCategory,
  useAiConsult,
  useAiHistory,
  useClearAiHistory,
} from '../../src/api/ai.api';
import { extractApiErrorMessage } from '../../src/api/client';
import { Button } from '../../src/components/ui/Button';
import { ProfileCornerButton } from '../../src/components/ui/UserAvatar';
import { useThemeColors } from '../../src/store/theme.store';

type QuickPrompt = {
  id: string;
  label: string;
  prompt: string;
  category: AiCategory;
  icon: LucideIcon;
};

const QUICK_PROMPTS: readonly QuickPrompt[] = [
  {
    id: 'routine',
    label: 'Rutina',
    prompt: 'Analiza mi rutina actual y dime qué mejorar',
    category: 'ROUTINE',
    icon: Dumbbell,
  },
  {
    id: 'technique',
    label: 'Técnica',
    prompt: '¿Cómo mejorar mi técnica en press de banca?',
    category: 'TECHNIQUE',
    icon: Target,
  },
  {
    id: 'nutrition',
    label: 'Nutrición',
    prompt: '¿Qué comer antes y después de entrenar?',
    category: 'NUTRITION',
    icon: Utensils,
  },
  {
    id: 'general',
    label: 'Constancia',
    prompt: 'Dame un plan para no perder constancia esta semana',
    category: 'GENERAL',
    icon: CalendarCheck,
  },
];

type ChatBubble =
  | { key: string; role: 'user'; text: string; createdAt?: string }
  | { key: string; role: 'assistant'; text: string; createdAt?: string }
  | { key: 'thinking'; role: 'thinking' };

function formatTime(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

function ThinkingBubble() {
  const themeColors = useThemeColors();
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View className="mb-3 max-w-[85%] self-start">
      <View className="flex-row items-center gap-2.5 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 dark:border-dark-border dark:bg-dark-card">
        <View className="h-6 w-6 items-center justify-center rounded-full bg-accent/15 dark:bg-dark-accent/20">
          <Sparkles size={13} color={themeColors.accent} />
        </View>
        <Animated.Text
          style={{ opacity: pulse }}
          className="text-sm font-medium text-secondary dark:text-dark-secondary"
        >
          Pensando con tus datos...
        </Animated.Text>
        <ActivityIndicator size="small" color={themeColors.accent} />
      </View>
    </View>
  );
}

export default function ClientAiScreen() {
  const themeColors = useThemeColors();
  const listRef = useRef<FlatList<ChatBubble>>(null);

  const historyQuery = useAiHistory();
  const consultMutation = useAiConsult();
  const clearMutation = useClearAiHistory();

  const [input, setInput] = useState('');
  const [optimisticPrompt, setOptimisticPrompt] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const historyItems = historyQuery.data;

  const bubbles = useMemo<ChatBubble[]>(() => {
    const items: ChatBubble[] = [];
    for (const record of historyItems ?? []) {
      if (record.prompt.trim().length > 0) {
        items.push({
          key: `u-${record.id}`,
          role: 'user',
          text: record.prompt.trim(),
          createdAt: record.created_at,
        });
      }
      if (record.response.trim().length > 0) {
        items.push({
          key: `a-${record.id}`,
          role: 'assistant',
          text: record.response.trim(),
          createdAt: record.created_at,
        });
      }
    }

    if (optimisticPrompt !== null) {
      items.push({
        key: 'optimistic-user',
        role: 'user',
        text: optimisticPrompt,
      });
      items.push({
        key: 'thinking',
        role: 'thinking',
      });
    }

    return items;
  }, [historyItems, optimisticPrompt]);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated });
    });
  }, []);

  useEffect(() => {
    if (bubbles.length > 0) {
      scrollToBottom(true);
    }
  }, [bubbles.length, scrollToBottom]);

  const handleSend = useCallback(
    (rawPrompt: string, category: AiCategory = 'GENERAL') => {
      const trimmed = rawPrompt.trim();
      if (!trimmed || consultMutation.isPending) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      setSendError(null);
      setInput('');
      setOptimisticPrompt(trimmed);

      consultMutation.mutate(
        { prompt: trimmed, category },
        {
          onSuccess: () => {
            setOptimisticPrompt(null);
            Haptics.selectionAsync().catch(() => undefined);
          },
          onError: (err) => {
            setOptimisticPrompt(null);
            setInput(trimmed);
            setSendError(extractApiErrorMessage(err));
          },
        },
      );
    },
    [consultMutation],
  );

  const handleConfirmClear = () => {
    if ((historyItems?.length ?? 0) === 0 || clearMutation.isPending) return;

    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert(
      'Limpiar conversación',
      'Se eliminará todo tu historial de chat con el asistente IA. Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: () => {
            setSendError(null);
            clearMutation.mutate(undefined, {
              onError: (err) => setSendError(extractApiErrorMessage(err)),
            });
          },
        },
      ],
    );
  };

  const hasHistory = (historyItems?.length ?? 0) > 0;
  const canSend = input.trim().length > 0 && !consultMutation.isPending;

  const renderBubble = useCallback(
    ({ item }: { item: ChatBubble }) => {
      if (item.role === 'thinking') {
        return <ThinkingBubble />;
      }

      const time = formatTime(item.createdAt);

      if (item.role === 'user') {
        return (
          <View className="mb-3 max-w-[82%] self-end">
            <View className="rounded-2xl rounded-br-sm bg-accent px-4 py-3 dark:bg-dark-accent">
              <Text className="text-[15px] leading-6 text-white">{item.text}</Text>
            </View>
            {time ? (
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="mt-1 text-right text-[11px] text-secondary dark:text-dark-secondary"
              >
                {time}
              </Text>
            ) : null}
          </View>
        );
      }

      return (
        <View className="mb-4 max-w-[90%] self-start">
          <View className="rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3.5 dark:border-dark-border dark:bg-dark-card">
            <View className="mb-1.5 flex-row items-center gap-1.5">
              <View className="h-5 w-5 items-center justify-center rounded-full bg-accent/15 dark:bg-dark-accent/20">
                <Sparkles size={11} color={themeColors.accent} />
              </View>
              <Text className="text-xs font-semibold text-accent dark:text-dark-accent">
                Coach IA
              </Text>
            </View>
            <Text className="text-[15px] leading-6 text-primary dark:text-dark-primary">
              {item.text}
            </Text>
          </View>
          {time ? (
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="mt-1 text-[11px] text-secondary dark:text-dark-secondary"
            >
              {time}
            </Text>
          ) : null}
        </View>
      );
    },
    [themeColors.accent],
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background dark:bg-dark-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Cabecera superior */}
        <View className="flex-row items-center justify-between gap-2 border-b border-border/80 px-5 pb-3 pt-2 dark:border-dark-border/80">
          <View className="flex-1 gap-0.5">
            <Text
              numberOfLines={1}
              className="text-xl font-bold tracking-tight text-primary dark:text-dark-primary"
            >
              Asistente IA
            </Text>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-success" />
              <Text
                numberOfLines={1}
                className="text-xs text-secondary dark:text-dark-secondary"
              >
                Conoce tu perfil y rutina
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-1.5">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir Arquitecto de rutinas IA"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                router.push('/(client)/ai-architect');
              }}
              className="min-h-[38px] flex-row items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 active:opacity-80 dark:border-dark-accent/35 dark:bg-dark-accent/15"
            >
              <Wand2 size={13} color={themeColors.accent} />
              <Text className="text-xs font-semibold text-accent dark:text-dark-accent">
                Arquitecto
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar historial del chat"
              disabled={!hasHistory || clearMutation.isPending}
              onPress={handleConfirmClear}
              className={`h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-75 dark:border-dark-border dark:bg-dark-card ${
                !hasHistory || clearMutation.isPending ? 'opacity-40' : ''
              }`}
            >
              {clearMutation.isPending ? (
                <ActivityIndicator size="small" color={themeColors.textSecondary} />
              ) : (
                <Trash2 size={16} color={themeColors.textSecondary} />
              )}
            </Pressable>

            <ProfileCornerButton />
          </View>
        </View>

        {/* Banner de error */}
        {sendError ? (
          <View className="mx-5 mt-3 flex-row items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
            <Text className="flex-1 text-xs font-medium text-danger">{sendError}</Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setSendError(null)}
            >
              <Text className="text-xs font-semibold text-danger">Cerrar</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Cuerpo del chat */}
        {historyQuery.isLoading ? (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <ActivityIndicator size="large" color={themeColors.accent} />
            <Text className="text-sm text-secondary dark:text-dark-secondary">
              Cargando conversación...
            </Text>
          </View>
        ) : historyQuery.isError ? (
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <Text className="text-center text-sm text-danger">
              {extractApiErrorMessage(historyQuery.error)}
            </Text>
            <Button
              title="Reintentar"
              variant="secondary"
              loading={historyQuery.isRefetching}
              onPress={() => void historyQuery.refetch()}
            />
          </View>
        ) : bubbles.length === 0 ? (
          <ScrollView
            className="flex-1"
            contentContainerClassName="flex-grow justify-center px-5 py-6"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="mb-6 items-center gap-3">
              <View className="h-14 w-14 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 dark:border-dark-accent/30 dark:bg-dark-accent/15">
                <Sparkles size={26} color={themeColors.accent} />
              </View>
              <View className="items-center gap-1.5">
                <Text className="text-center text-2xl font-bold tracking-tight text-primary dark:text-dark-primary">
                  ¿En qué te ayudo hoy?
                </Text>
                <Text className="max-w-[300px] text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
                  Consulta sobre tu rutina actual, técnica de ejercicios, descansos o nutrición
                  adaptada a tus objetivos.
                </Text>
              </View>
            </View>

            <View className="gap-2.5">
              {QUICK_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    disabled={consultMutation.isPending}
                    onPress={() => handleSend(item.prompt, item.category)}
                    className="min-h-[56px] flex-row items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 active:scale-[0.99] active:opacity-85 dark:border-dark-border dark:bg-dark-card"
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                      <Icon size={17} color={themeColors.accent} />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent dark:text-dark-accent">
                        {item.label}
                      </Text>
                      <Text className="text-sm font-medium leading-5 text-primary dark:text-dark-primary">
                        {item.prompt}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <FlatList
            ref={listRef}
            data={bubbles}
            keyExtractor={(item) => item.key}
            renderItem={renderBubble}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollToBottom(true)}
          />
        )}

        {/* Barra de entrada inferior */}
        <View className="border-t border-border bg-card px-4 py-3 dark:border-dark-border dark:bg-dark-card">
          <View className="flex-row items-end gap-2.5">
            <View className="min-h-[48px] flex-1 justify-center rounded-2xl border border-border bg-background px-4 py-2 dark:border-dark-border dark:bg-dark-background">
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Pregúntale a tu coach IA..."
                placeholderTextColor={themeColors.textSecondary}
                selectionColor={themeColors.accent}
                multiline
                maxLength={1000}
                editable={!consultMutation.isPending}
                style={{ maxHeight: 104 }}
                className="text-[15px] leading-5 text-primary dark:text-dark-primary"
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enviar mensaje"
              disabled={!canSend}
              onPress={() => handleSend(input, 'GENERAL')}
              className={`h-12 w-12 items-center justify-center rounded-full active:scale-95 ${
                canSend
                  ? 'bg-accent dark:bg-dark-accent'
                  : 'border border-border bg-background opacity-50 dark:border-dark-border dark:bg-dark-background'
              }`}
            >
              {consultMutation.isPending ? (
                <ActivityIndicator size="small" color={themeColors.accent} />
              ) : (
                <ArrowUp
                  size={20}
                  color={canSend ? themeColors.accentForeground : themeColors.textSecondary}
                  strokeWidth={2.4}
                />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
