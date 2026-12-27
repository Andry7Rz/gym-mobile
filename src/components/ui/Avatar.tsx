import { Text, View } from 'react-native';

type Props = {
  name: string;
  size?: number;
};

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({ name, size = 48 }: Props) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className="items-center justify-center bg-accent dark:bg-dark-accent"
    >
      <Text
        style={{ fontSize: size * 0.36 }}
        className="font-bold text-white dark:text-white"
      >
        {initials(name)}
      </Text>
    </View>
  );
}
