import { useLocalSearchParams } from 'expo-router';
import { ChatRoom } from '../../../src/components/chat/ChatRoom';

export default function TrainerChatScreen() {
  const { userId } = useLocalSearchParams<{ userId: string | string[] }>();
  const rawId = Array.isArray(userId) ? userId[0] : userId;
  const numericUserId = Number(rawId);

  return <ChatRoom otherUserId={numericUserId} returnTo="/(trainer)/messages" />;
}
