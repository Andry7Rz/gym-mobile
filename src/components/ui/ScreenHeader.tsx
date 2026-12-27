import { ReactNode } from 'react';
import { Text, View } from 'react-native';

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  right?: ReactNode;
};

export function ScreenHeader({ title, subtitle, right }: Props) {
  return (
    <View className="mb-6 flex-row items-center justify-between gap-4">
      <View className="flex-1 gap-1">
        <Text className="text-3xl font-bold tracking-tight text-primary dark:text-dark-primary">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-base leading-6 text-secondary dark:text-dark-secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
