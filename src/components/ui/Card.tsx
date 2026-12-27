import { ReactNode } from 'react';
import { View, ViewProps } from 'react-native';

type Props = ViewProps & {
  children: ReactNode;
  className?: string;
};

export function Card({ children, className = '', ...rest }: Props) {
  return (
    <View
      className={`rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card ${className}`}
      {...rest}
    >
      {children}
    </View>
  );
}
