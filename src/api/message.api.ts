import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { useAuthStore } from '../store/auth.store';
import { RoleCode } from '../types/auth.types';

export interface MessageUserSummary {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_id: string | null;
  role_code: RoleCode;
}

export interface DirectMessage {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface ConversationSummary {
  other_user: MessageUserSummary;
  last_message: DirectMessage | null;
  unread_count: number;
}

export interface ChatThreadResponse {
  other_user: MessageUserSummary;
  messages: DirectMessage[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toNullableString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

function normalizeRoleCode(value: unknown): RoleCode {
  if (value === 'ADM' || value === 'TRN' || value === 'CLI') {
    return value;
  }
  return 'CLI';
}

function normalizeMessageUser(raw: unknown): MessageUserSummary | null {
  if (!isRecord(raw)) return null;

  const id = toNumber(raw.id, 0);
  if (id <= 0) return null;

  const firstName = typeof raw.first_name === 'string' ? raw.first_name.trim() : '';
  const lastName = typeof raw.last_name === 'string' ? raw.last_name.trim() : '';
  const fullNameRaw = typeof raw.full_name === 'string' ? raw.full_name.trim() : '';
  const fullName = fullNameRaw || `${firstName} ${lastName}`.trim() || 'Usuario';

  return {
    id,
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    avatar_id: toNullableString(raw.avatar_id),
    role_code: normalizeRoleCode(raw.role_code),
  };
}

function normalizeDirectMessage(raw: unknown): DirectMessage | null {
  if (!isRecord(raw)) return null;

  const content = typeof raw.content === 'string' ? raw.content : '';
  const id = toNumber(raw.id, 0);
  const senderId = toNumber(raw.sender_id, 0);
  const receiverId = toNumber(raw.receiver_id, 0);

  if (id === 0 && !content) return null;

  return {
    id,
    sender_id: senderId,
    receiver_id: receiverId,
    content,
    is_read: Boolean(raw.is_read),
    created_at:
      typeof raw.created_at === 'string' && raw.created_at.trim().length > 0
        ? raw.created_at
        : new Date().toISOString(),
  };
}

function normalizeConversationSummary(raw: unknown): ConversationSummary | null {
  if (!isRecord(raw)) return null;

  const otherUser = normalizeMessageUser(raw.other_user);
  if (!otherUser) return null;

  return {
    other_user: otherUser,
    last_message: normalizeDirectMessage(raw.last_message),
    unread_count: Math.max(0, toNumber(raw.unread_count, 0)),
  };
}

export async function getConversations(): Promise<ConversationSummary[]> {
  const { data } = await apiClient.get<unknown>('/api/messages/conversations');

  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.conversations)
      ? data.conversations
      : isRecord(data) && Array.isArray(data.data)
        ? data.data
        : [];

  return list
    .map(normalizeConversationSummary)
    .filter((item): item is ConversationSummary => item !== null);
}

export async function getChatMessages(
  otherUserId: number,
  limit = 50,
): Promise<ChatThreadResponse> {
  const { data } = await apiClient.get<unknown>(`/api/messages/${otherUserId}`, {
    params: { limit },
  });

  const root = isRecord(data) && isRecord(data.data) ? data.data : data;
  if (!isRecord(root)) {
    throw new Error('No se pudieron cargar los mensajes.');
  }

  const otherUser = normalizeMessageUser(root.other_user) ?? {
    id: otherUserId,
    first_name: '',
    last_name: '',
    full_name: 'Conversación',
    avatar_id: null,
    role_code: 'TRN',
  };

  const rawMessages = Array.isArray(root.messages) ? root.messages : [];
  const messages = rawMessages
    .map(normalizeDirectMessage)
    .filter((item): item is DirectMessage => item !== null);

  return {
    other_user: otherUser,
    messages,
  };
}

export async function sendDirectMessage(
  otherUserId: number,
  content: string,
): Promise<DirectMessage> {
  const trimmed = content.trim();
  const { data } = await apiClient.post<unknown>(`/api/messages/${otherUserId}`, {
    content: trimmed,
  });

  const candidate =
    isRecord(data) && isRecord(data.data)
      ? data.data
      : isRecord(data) && isRecord(data.message)
        ? data.message
        : data;

  const normalized = normalizeDirectMessage(candidate);
  if (!normalized) {
    throw new Error('Respuesta inesperada al enviar el mensaje.');
  }
  return normalized;
}

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'] as const,
    queryFn: getConversations,
    refetchInterval: 15000,
  });
}

export function useChatMessages(otherUserId: number) {
  const isValid = Number.isFinite(otherUserId) && otherUserId > 0;

  return useQuery({
    queryKey: ['messages', otherUserId] as const,
    queryFn: () => getChatMessages(otherUserId, 50),
    enabled: isValid,
    refetchInterval: 5000,
  });
}

interface OptimisticMessageContext {
  previousThread?: ChatThreadResponse;
  tempId: number;
}

export function useSendMessage(otherUserId: number) {
  const queryClient = useQueryClient();

  return useMutation<DirectMessage, unknown, string, OptimisticMessageContext>({
    mutationFn: (content: string) => sendDirectMessage(otherUserId, content),
    onMutate: async (content) => {
      const queryKey = ['messages', otherUserId] as const;
      await queryClient.cancelQueries({ queryKey });

      const previousThread = queryClient.getQueryData<ChatThreadResponse>(queryKey);
      const currentUserId = toNumber(useAuthStore.getState().user?.id, 0);
      const tempId = -Date.now();

      const optimisticMessage: DirectMessage = {
        id: tempId,
        sender_id: currentUserId,
        receiver_id: otherUserId,
        content: content.trim(),
        is_read: false,
        created_at: new Date().toISOString(),
      };

      if (previousThread) {
        queryClient.setQueryData<ChatThreadResponse>(queryKey, {
          ...previousThread,
          messages: [...previousThread.messages, optimisticMessage],
        });
      }

      return { previousThread, tempId };
    },
    onError: (_error, _content, context) => {
      if (context?.previousThread) {
        queryClient.setQueryData<ChatThreadResponse>(
          ['messages', otherUserId],
          context.previousThread,
        );
      }
    },
    onSuccess: (savedMessage, _content, context) => {
      const queryKey = ['messages', otherUserId] as const;
      queryClient.setQueryData<ChatThreadResponse>(queryKey, (current) => {
        if (!current) return current;

        const withoutDuplicates = current.messages.filter(
          (msg) => msg.id !== context?.tempId && msg.id !== savedMessage.id,
        );

        return {
          ...current,
          messages: [...withoutDuplicates, savedMessage],
        };
      });

      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages', otherUserId] });
    },
  });
}
