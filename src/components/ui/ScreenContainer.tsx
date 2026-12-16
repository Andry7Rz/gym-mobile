import { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  className?: string;
};

export function ScreenContainer({ children, scroll = false, className = '' }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName={`px-4 py-4 ${className}`}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View className={`flex-1 px-4 py-4 ${className}`}>{children}</View>
      )}
    </SafeAreaView>
  );
}
