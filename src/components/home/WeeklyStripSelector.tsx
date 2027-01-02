import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';
import type { WeekStripDayInfo } from './home.utils';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

export interface WeeklyStripDayItem extends WeekStripDayInfo {
  isToday: boolean;
  hasRoutine: boolean;
  isCompleted: boolean;
}

type Props = {
  days: readonly WeeklyStripDayItem[];
  selectedDow: number;
  onSelectDow: (dow: number) => void;
};

/**
 * Tira semanal interactiva de 7 días (Lunes a Domingo).
 * Permite inspeccionar cualquier día de la semana con diferenciación limpia entre
 * días entrenados, días con rutina programada, descanso y el día actual.
 */
export function WeeklyStripSelector({ days, selectedDow, onSelectDow }: Props) {
  const c = useThemeColors();

  return (
    <View className="flex-row justify-between gap-1.5">
      {days.map((item) => {
        const isSelected = item.dow === selectedDow;

        const containerClass = isSelected
          ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
          : item.isCompleted
            ? 'border-success/40 bg-success/10'
            : item.hasRoutine
              ? 'border-accent/25 bg-accent/10 dark:border-dark-accent/30 dark:bg-dark-accent/15'
              : 'border-border bg-card dark:border-dark-border dark:bg-dark-card';

        const letterClass = isSelected
          ? 'text-white/85'
          : item.isToday
            ? 'text-accent dark:text-dark-accent'
            : 'text-secondary dark:text-dark-secondary';

        const numberClass = isSelected
          ? 'text-white'
          : 'text-primary dark:text-dark-primary';

        return (
          <Pressable
            key={item.dow}
            accessibilityRole="button"
            accessibilityLabel={`Día ${item.letter} ${item.dayOfMonth}${item.isToday ? ', hoy' : ''}${item.isCompleted ? ', completado' : item.hasRoutine ? ', con rutina' : ', descanso'}`}
            accessibilityState={{ selected: isSelected }}
            onPress={() => {
              triggerHaptic('selection');
              onSelectDow(item.dow);
            }}
            style={{ borderRadius: 18 }}
            className={`min-h-[72px] flex-1 items-center justify-between border py-2.5 active:scale-95 ${containerClass}`}
          >
            {/* Letra del día + indicador discreto si es Hoy */}
            <View className="items-center gap-0.5">
              <Text className={`text-[11px] font-bold ${letterClass}`}>
                {item.letter}
              </Text>
              <View
                style={{
                  width: 10,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: item.isToday
                    ? isSelected
                      ? c.accentForeground
                      : c.accent
                    : 'transparent',
                }}
              />
            </View>

            {/* Número real del día del mes */}
            <Text style={TAB_NUM} className={`text-[15px] font-extrabold ${numberClass}`}>
              {item.dayOfMonth}
            </Text>

            {/* Indicador inferior: Check de logro o punto de rutina */}
            <View className="h-3.5 items-center justify-center">
              {item.isCompleted ? (
                <View
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    backgroundColor: isSelected ? 'rgba(255,255,255,0.25)' : c.success,
                  }}
                  className="items-center justify-center"
                >
                  <Check size={9} strokeWidth={3.2} color="#FFFFFF" />
                </View>
              ) : item.hasRoutine ? (
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 2.5,
                    backgroundColor: isSelected ? c.accentForeground : c.accent,
                  }}
                />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
