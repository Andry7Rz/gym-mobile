import { ReactNode } from 'react';
import { View, ViewProps } from 'react-native';

type Props = ViewProps & {
  children: ReactNode;
};

export function Card({ children, className = '', ...rest }: Props & { className?: string }) {
  return (
    <View className={`rounded-lg border border-border bg-card p-4 ${className}`} {...rest}>
      {children}
    </View>
  );
}
