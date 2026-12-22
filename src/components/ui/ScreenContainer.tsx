import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, ScrollViewProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  keyboardAvoiding?: boolean;
  className?: string;
  refreshControl?: ScrollViewProps['refreshControl'];
};

export function ScreenContainer({
  children,
  header,
  footer,
  scroll = false,
  keyboardAvoiding = false,
  className = '',
  refreshControl,
}: Props) {
  const body = scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName={`flex-grow px-5 py-5 ${className}`}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View className={`flex-1 px-5 py-5 ${className}`}>{children}</View>
  );

  const inner = (
    <View className="flex-1">
      {header ? <View className="px-5 pt-3">{header}</View> : null}
      {body}
      {footer ? (
        <View className="border-t border-border/60 bg-background px-5 pb-4 pt-3 dark:border-dark-border/60 dark:bg-dark-background">
          {footer}
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-dark-background">
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}
