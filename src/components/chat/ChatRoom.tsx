import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  ListRenderItem,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Href, router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, MessageCircle, Send } from 'lucide-react-native';
import { extractApiErrorMessage } from '../../api/client';
import { DirectMessage, useChatMessages, useSendMessage } from '../../api/message.api';
import { useAuthStore } from '../../store/auth.store';
import { useThemeColors } from '../../store/theme.store';
import { UserAvatar } from '../ui/UserAvatar';

export interface ChatRoomProps {
  otherUserId: number;
  returnTo: string;
}

function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getRoleSubtitle(roleCode?: string | null): string {
  if (roleCode === 'TRN') return 'Entrenador';
  if (roleCode === 'CLI') return 'Cliente';
  if (roleCode === 'ADM') return 'Soporte';
  return 'Usuario';
}

export function ChatRoom({ otherUserId, returnTo }: ChatRoomProps) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const authUser = useAuthStore((s) => s.user);
  const currentUserId = authUser?.id !== undefined ? Number(authUser.id) : 0;

  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList<DirectMessage>>(null);
  const lastMessageIdRef = useRef<number | null>(null);
  const hasInitialScrolledRef = useRef(false);

  const chatQuery = useChatMessages(otherUserId);
  const sendMutation = useSendMessage(otherUserId);

  const otherUser = chatQuery.data?.other_user;
  const messages = useMemo(() => chatQuery.data?.messages ?? [], [chatQuery.data?.messages]);

  const handleGoBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    router.navigate(returnTo as Href);
  }, [returnTo]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        router.navigate(returnTo as Href);
        return true;
      });
      return () => subscription.remove();
    }, [returnTo]),
  );

  useEffect(() => {
    lastMessageIdRef.current = null;
    hasInitialScrolledRef.current = false;
  }, [otherUserId]);

  useEffect(() => {
    if (messages.length === 0) return;
    const newest = messages[messages.length - 1];
    if (!newest) return;

    if (!hasInitialScrolledRef.current) {
      hasInitialScrolledRef.current = true;
      lastMessageIdRef.current = newest.id;
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 60);
      return;
    }

    if (newest.id !== lastMessageIdRef.current) {
      lastMessageIdRef.current = newest.id;
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 40);
    }
  }, [messages]);

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || sendMutation.isPending) return;

    setSendError(null);
    setDraft('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    sendMutation.mutate(trimmed, {
      onError: (err) => {
        setDraft(trimmed);
        setSendError(extractApiErrorMessage(err));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      },
    });
  };

  const renderMessage: ListRenderItem<DirectMessage> = useCallback(
    ({ item }) => {
      const isMine = Number(item.sender_id) === currentUserId;
      const isOptimistic = item.id < 0;

      return (
        <View className={`mb-2.5 flex-row ${isMine ? 'justify-end' : 'justify-start'}`}>
          <View
            className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${
              isMine
                ? 'rounded-br-sm bg-accent dark:bg-dark-accent'
                : 'rounded-bl-sm border border-border bg-card dark:border-dark-border dark:bg-dark-card'
            } ${isOptimistic ? 'opacity-80' : ''}`}
          >
            <Text
              style={isMine ? { color: c.accentForeground } : undefined}
              className={`text-[15px] leading-5 ${
                isMine ? '' : 'text-primary dark:text-dark-primary'
              }`}
            >
              {item.content}
            </Text>
            <Text
              style={{
                fontVariant: ['tabular-nums'],
                ...(isMine ? { color: c.accentForeground, opacity: 0.78 } : undefined),
              }}
              className={`mt-1 self-end text-[11px] ${
                isMine ? '' : 'text-secondary dark:text-dark-secondary'
              }`}
            >
              {formatMessageTime(item.created_at)}
            </Text>
          </View>
        </View>
      );
    },
    [c.accentForeground, currentUserId],
  );

  const canSend = draft.trim().length > 0 && !sendMutation.isPending;
  const otherDisplayName = otherUser?.full_name || 'tu entrenador';

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background dark:bg-dark-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="flex-row items-center gap-3 border-b border-border bg-card px-4 py-3 dark:border-dark-border dark:bg-dark-card">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={handleGoBack}
            className="h-11 w-11 items-center justify-center rounded-xl active:opacity-75"
          >
            <ArrowLeft size={22} color={c.textPrimary} />
          </Pressable>

          <UserAvatar
            size={40}
            avatarId={otherUser?.avatar_id}
            firstName={otherUser?.first_name}
            lastName={otherUser?.last_name}
            fullName={otherUser?.full_name}
          />

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-base font-bold text-primary dark:text-dark-primary"
            >
              {otherUser?.full_name ?? 'Chat'}
            </Text>
            <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
              {otherUser ? getRoleSubtitle(otherUser.role_code) : 'Conectando...'}
            </Text>
          </View>
        </View>

        {chatQuery.isLoading ? (
          <View className="flex-1 items-center justify-center px-6">
            <ActivityIndicator color={c.accent} />
            <Text className="mt-3 text-sm text-secondary dark:text-dark-secondary">
              Cargando conversación...
            </Text>
          </View>
        ) : chatQuery.isError ? (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <Text className="text-center text-sm font-medium text-danger">
              {extractApiErrorMessage(chatQuery.error)}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void chatQuery.refetch()}
              className="min-h-[44px] items-center justify-center rounded-xl border border-border bg-card px-5 dark:border-dark-border dark:bg-dark-card"
            >
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Reintentar
              </Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderMessage}
            className="flex-1"
            contentContainerClassName={
              messages.length === 0 ? 'flex-grow justify-center px-6' : 'px-4 py-4'
            }
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View className="items-center gap-3 py-10">
                <View className="h-14 w-14 items-center justify-center rounded-full border border-border bg-card dark:border-dark-border dark:bg-dark-card">
                  <MessageCircle size={24} color={c.accent} />
                </View>
                <Text className="text-center text-base font-semibold text-primary dark:text-dark-primary">
                  Inicia la conversación con {otherDisplayName}
                </Text>
                <Text className="px-4 text-center text-sm text-secondary dark:text-dark-secondary">
                  Envía tu primer mensaje para coordinar objetivos, dudas o ajustes en tu rutina.
                </Text>
              </View>
            }
          />
        )}

        <View
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
          className="border-t border-border bg-card px-4 pt-3 dark:border-dark-border dark:bg-dark-card"
        >
          {sendError ? (
            <View className="mb-2 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2">
              <Text className="text-xs font-medium text-danger">{sendError}</Text>
            </View>
          ) : null}

          <View className="flex-row items-end gap-2.5">
            <View className="min-h-[48px] flex-1 justify-center rounded-2xl border border-border bg-background px-4 py-1.5 dark:border-dark-border dark:bg-dark-background">
              <TextInput
                value={draft}
                onChangeText={(text) => {
                  setDraft(text);
                  if (sendError) setSendError(null);
                }}
                placeholder="Escribe un mensaje..."
                placeholderTextColor={c.textSecondary}
                multiline
                maxLength={1000}
                style={{ maxHeight: 112 }}
                className="text-[15px] leading-5 text-primary dark:text-dark-primary"
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enviar mensaje"
              disabled={!canSend}
              onPress={handleSend}
              className={`h-12 w-12 items-center justify-center rounded-full active:scale-95 ${
                canSend
                  ? 'bg-accent dark:bg-dark-accent'
                  : 'border border-border bg-background opacity-50 dark:border-dark-border dark:bg-dark-background'
              }`}
            >
              <Send
                size={19}
                color={canSend ? c.accentForeground : c.textSecondary}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
