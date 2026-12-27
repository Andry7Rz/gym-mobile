import { Text, View } from 'react-native';
import { Dumbbell } from 'lucide-react-native';

type Props = {
  title: string;
  subtitle?: string;
};

/** Banner azul de marca para pantallas de autenticación. */
export function AuthBanner({ title, subtitle }: Props) {
  return (
    <View className="overflow-hidden rounded-3xl bg-accent p-6 dark:bg-dark-accent">
      <View className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <View className="absolute -bottom-12 right-10 h-28 w-28 rounded-full bg-white/10" />
      <View className="gap-4">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
          <Dumbbell size={24} color="#FFFFFF" />
        </View>
        <View className="gap-1">
          <Text className="text-3xl font-extrabold tracking-tight text-white">{title}</Text>
          {subtitle ? (
            <Text className="text-base leading-6 text-white/85">{subtitle}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
