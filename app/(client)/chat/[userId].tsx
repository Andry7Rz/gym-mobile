import { useLocalSearchParams } from 'expo-router';
import { ChatRoom } from '../../../src/components/chat/ChatRoom';

export default function ClientChatScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const otherUserId = Number(userId);

  return <ChatRoom otherUserId={otherUserId} returnTo="/(client)/find-trainer" />;
}
