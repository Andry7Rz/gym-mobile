import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { DAY_LETTERS, DAY_NAMES } from './routine.utils';

type Props = {
  selected: number[];
  onToggle: (dow: number) => void;
};

/** Selector táctil L M X J V S D (1 = Lunes ... 7 = Domingo). */
export function WeekDayPicker({ selected, onToggle }: Props) {
  return (
    <View className="flex-row gap-2">
      {DAY_LETTERS.map((letter, i) => {
        const dow = i + 1;
        const on = selected.includes(dow);
        return (
          <Pressable
            key={letter + dow}
            accessibilityRole="button"
            accessibilityLabel={DAY_NAMES[i]}
            accessibilityState={{ selected: on }}
            onPress={() => {
              void Haptics.selectionAsync();
              onToggle(dow);
            }}
            className={`h-12 flex-1 items-center justify-center rounded-xl border active:opacity-70 ${
              on
                ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
            }`}
          >
            <Text
              className={`text-base font-bold ${
                on ? 'text-white dark:text-dark-background' : 'text-secondary dark:text-dark-secondary'
              }`}
            >
              {letter}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
