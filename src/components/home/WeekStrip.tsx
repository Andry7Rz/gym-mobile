import { Text, View } from 'react-native';

const LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function ymd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

type Props = { sessionDates: string[] };

export function WeekStrip({ sessionDates }: Props) {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const todayKey = ymd(today);
  const done = new Set(sessionDates);

  return (
    <View className="flex-row justify-between">
      {LABELS.map((label, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const key = ymd(d);
        const isDone = done.has(key);
        const isToday = key === todayKey;
        return (
          <View key={label} className="items-center gap-1.5">
            <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">{label}</Text>
            <View
              className={`h-10 w-10 items-center justify-center rounded-full border-2 ${
                isDone ? 'bg-accent dark:bg-dark-accent' : 'bg-card dark:bg-dark-card'
              } ${
                isToday
                  ? 'border-accent dark:border-dark-accent'
                  : isDone
                    ? 'border-transparent'
                    : 'border-border dark:border-dark-border'
              }`}
            >
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className={`text-sm font-semibold ${
                  isDone ? 'text-white dark:text-dark-background' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {d.getDate()}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
