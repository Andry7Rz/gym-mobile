import { useCallback, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { MessageSquare } from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import {
  ConversationSummary,
  useConversations,
} from '../../src/api/message.api';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ProfileCornerButton, UserAvatar } from '../../src/components/ui/UserAvatar';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors } from '../../src/store/theme.store';

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

function formatConversationTime(isoDate?: string | null): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return 'Ayer';
  }

  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export default function TrainerMessagesScreen() {
  const c = useThemeColors();
  const authUser = useAuthStore((s) => s.user);
  const currentUserId = authUser?.id !== undefined ? Number(authUser.id) : 0;

  const conversationsQuery = useConversations();
  const [refreshing, setRefreshing] = useState(false);

  const conversations = conversationsQuery.data ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await conversationsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [conversationsQuery]);

  const renderItem: ListRenderItem<ConversationSummary> = useCallback(
    ({ item }) => {
      const hasUnread = item.unread_count > 0;
      const last = item.last_message;
      const isMine = last ? Number(last.sender_id) === currentUserId : false;
      const preview = last
        ? `${isMine ? 'Tú: ' : ''}${last.content}`
        : 'Toca para iniciar conversación';

      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Abrir chat con ${item.other_user.full_name}`}
          onPress={() => {
            Haptics.selectionAsync().catch(() => undefined);
            router.push(`/(trainer)/chat/${item.other_user.id}`);
          }}
          className="flex-row items-center gap-3.5 rounded-2xl border border-border bg-card px-4 py-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
        >
          <UserAvatar
            size={48}
            avatarId={item.other_user.avatar_id}
            firstName={item.other_user.first_name}
            lastName={item.other_user.last_name}
            fullName={item.other_user.full_name}
          />

          <View className="flex-1 gap-1">
            <View className="flex-row items-center justify-between gap-2">
              <Text
                numberOfLines={1}
                className="flex-1 text-base font-bold text-primary dark:text-dark-primary"
              >
                {item.other_user.full_name}
              </Text>
              {last ? (
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className={`text-xs ${
                    hasUnread
                      ? 'font-bold text-accent dark:text-dark-accent'
                      : 'font-medium text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {formatConversationTime(last.created_at)}
                </Text>
              ) : null}
            </View>

            <View className="flex-row items-center justify-between gap-2.5">
              <Text
                numberOfLines={1}
                className={`flex-1 text-sm ${
                  hasUnread
                    ? 'font-semibold text-primary dark:text-dark-primary'
                    : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {preview}
              </Text>

              {hasUnread ? (
                <View className="min-w-[22px] items-center justify-center rounded-full bg-accent px-1.5 py-0.5 dark:bg-dark-accent">
                  <Text
                    style={{
                      color: c.accentForeground,
                      fontVariant: ['tabular-nums'],
                    }}
                    className="text-[11px] font-bold"
                  >
                    {item.unread_count > 99 ? '99+' : item.unread_count}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
      );
    },
    [c.accentForeground, currentUserId],
  );

  return (
    <ScreenContainer>
      {/* Cabecera */}
      <View className="mb-5 flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-[28px] font-bold tracking-tight text-primary dark:text-dark-primary">
            Mensajes
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Comunicación directa 1 a 1 con tus alumnos
          </Text>
        </View>
        <ProfileCornerButton href="/(trainer)/profile" />
      </View>

      {conversationsQuery.isLoading && !conversationsQuery.data ? (
        <View className="gap-3">
          <Skeleton height={76} />
          <Skeleton height={76} />
          <Skeleton height={76} />
        </View>
      ) : conversationsQuery.isError && !conversationsQuery.data ? (
        <Card className="items-center gap-3 py-8">
          <Text className="text-center text-sm text-danger">
            {extractApiErrorMessage(conversationsQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            loading={conversationsQuery.isRefetching}
            onPress={() => void conversationsQuery.refetch()}
          />
        </Card>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => String(item.other_user.id)}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View className="h-2.5" />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void onRefresh()}
              tintColor={c.accent}
              colors={[c.accent]}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center py-10">
              <Card className="items-center gap-3.5 px-6 py-10">
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                  <MessageSquare size={26} color={c.accent} />
                </View>
                <View className="items-center gap-1">
                  <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
                    Sin conversaciones aún
                  </Text>
                  <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
                    Cuando aceptes alumnos o inicies un chat desde su ficha, tus conversaciones
                    aparecerán aquí.
                  </Text>
                </View>
              </Card>
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}
