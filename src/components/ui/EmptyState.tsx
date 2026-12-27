import { ReactNode } from 'react';
import { Text, View } from 'react-native';

type Props = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  heading?: string;
};

export function EmptyState({ icon, title, description, action, heading }: Props) {
  return (
    <View className="items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-10 dark:border-dark-border">
      {heading ? (
        <Text className="self-start text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          {heading}
        </Text>
      ) : null}
      <View className="h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
        {icon}
      </View>
      <View className="items-center gap-1.5">
        <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
          {title}
        </Text>
        <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
          {description}
        </Text>
      </View>
      {action ? <View className="w-full">{action}</View> : null}
    </View>
  );
}
