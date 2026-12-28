import { useEffect, useState } from 'react';
import { Alert, Animated, Easing, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  ChevronLeft,
  Dumbbell,
  Flame,
  HeartPulse,
  House,
  Sparkles,
  TrendingUp,
  User,
  Zap,
} from 'lucide-react-native';
import type { ComponentType } from 'react';
import { extractApiErrorMessage } from '../../src/api/client';
import { getExercises } from '../../src/api/exercise.api';
import { exerciseKeys } from '../../src/api/exercise.queries';
import { RoutineGoal, useGenerateRoutine } from '../../src/api/routine.api';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { WeekDayPicker } from '../../src/components/workouts/WeekDayPicker';
import { GOAL_OPTIONS } from '../../src/components/workouts/routine.utils';
import { draftFromGenerated, useRoutineDraftStore } from '../../src/store/routineDraft.store';
import { useThemeColors } from '../../src/store/theme.store';

const VIOLET = '#7C3AED';
const DURATIONS = [30, 45, 60, 75, 90];
const GOAL_ICONS: Record<RoutineGoal, ComponentType<{ size?: number; color?: string }>> = {
  HYPERTROPHY: TrendingUp,
  STRENGTH: Zap,
  FAT_LOSS: Flame,
  HEALTH: HeartPulse,
};
const EQUIPMENT = [
  { label: 'Gimnasio completo', Icon: Building2 },
  { label: 'Mancuernas en casa', Icon: House },
  { label: 'Peso corporal', Icon: User },
];
const FOCUS = ['Balanceado', 'Pecho y Espalda', 'Pierna y Glúteos', 'Brazos y Hombros', 'Core'];
const LOADING_MESSAGES = [
  'Analizando el catálogo de 50 ejercicios y distribuyendo volumen...',
  'Equilibrando grupos musculares por día...',
  'Ajustando series, descansos e intensidad...',
  'Puliendo los últimos detalles de tu semana...',
];

function LoadingView() {
  const [spin] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0.85));
  const [msg, setMsg] = useState(0);

  useEffect(() => {
    const a = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }),
    );
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.85, duration: 900, useNativeDriver: true }),
      ]),
    );
    a.start();
    b.start();
    const t = setInterval(() => setMsg((m) => (m + 1) % LOADING_MESSAGES.length), 3500);
    return () => {
      a.stop();
      b.stop();
      clearInterval(t);
    };
  }, [spin, pulse]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View className="flex-1 items-center justify-center gap-8 px-6">
      <Animated.View
        style={{
          transform: [{ scale: pulse }],
          height: 120,
          width: 120,
          borderRadius: 60,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: `${VIOLET}22`,
          borderWidth: 2,
          borderColor: `${VIOLET}66`,
        }}
      >
        <Animated.View style={{ transform: [{ rotate }] }}>
          <Sparkles size={52} color={VIOLET} />
        </Animated.View>
      </Animated.View>
      <View className="items-center gap-2">
        <Text className="text-xl font-bold text-primary dark:text-dark-primary">Arquitecto IA trabajando</Text>
        <Text className="text-center text-sm text-secondary dark:text-dark-secondary">{LOADING_MESSAGES[msg]}</Text>
      </View>
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
      {children}
    </Text>
  );
}

export default function AiArchitectScreen() {
  const c = useThemeColors();
  const qc = useQueryClient();
  const generate = useGenerateRoutine();
  const startAiPreview = useRoutineDraftStore((s) => s.startAiPreview);

  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [minutes, setMinutes] = useState(60);
  const [goal, setGoal] = useState<RoutineGoal>('HYPERTROPHY');
  const [equipment, setEquipment] = useState(EQUIPMENT[0].label);
  const [focus, setFocus] = useState(FOCUS[0]);
  const [notes, setNotes] = useState('');

  const toggleDay = (dow: number) => {
    setDays((prev) => {
      if (prev.includes(dow)) return prev.length > 1 ? prev.filter((d) => d !== dow) : prev;
      if (prev.length >= 6) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return prev;
      }
      return [...prev, dow].sort((a, b) => a - b);
    });
  };

  const submit = async () => {
    try {
      const res = await generate.mutateAsync({
        days_of_week: days,
        session_duration_minutes: minutes,
        goal,
        equipment,
        focus_area: focus,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      const catalog = await qc.ensureQueryData({ queryKey: exerciseKeys.all, queryFn: getExercises });
      const draft = draftFromGenerated(res.routine, catalog);
      if (draft.days.every((d) => d.exercises.length === 0)) {
        Alert.alert('Respuesta incompleta', 'La IA no devolvió ejercicios válidos. Intenta de nuevo.');
        return;
      }
      startAiPreview(draft, res.ai_history_id, res.message);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(client)/routine-studio');
    } catch (e) {
      Alert.alert('No se pudo generar tu plan', extractApiErrorMessage(e));
    }
  };

  if (generate.isPending) {
    return (
      <ScreenContainer>
        <LoadingView />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      footer={
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            void submit();
          }}
          className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl active:opacity-85"
          style={{ backgroundColor: VIOLET }}
        >
          <Sparkles size={18} color="#FFFFFF" />
          <Text className="text-base font-semibold text-white">Diseñar mi semana con IA</Text>
        </Pressable>
      }
    >
      <View className="mb-2 flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
        >
          <ChevronLeft size={26} color={c.textPrimary} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-xl font-bold text-primary dark:text-dark-primary">Arquitecto IA</Text>
          <Text className="text-xs text-secondary dark:text-dark-secondary">
            Tu semana, armada con el catálogo real de GymLab
          </Text>
        </View>
        <View className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: `${VIOLET}22` }}>
          <Sparkles size={22} color={VIOLET} />
        </View>
      </View>

      <SectionTitle>¿Qué días puedes entrenar? (1 a 6)</SectionTitle>
      <WeekDayPicker selected={days} onToggle={toggleDay} />

      <SectionTitle>Tiempo por sesión</SectionTitle>
      <View className="flex-row gap-2">
        {DURATIONS.map((m) => {
          const on = m === minutes;
          return (
            <Pressable
              key={m}
              accessibilityRole="button"
              onPress={() => {
                void Haptics.selectionAsync();
                setMinutes(m);
              }}
              className={`min-h-[56px] flex-1 items-center justify-center rounded-xl border ${
                on ? '' : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
              style={on ? { borderColor: VIOLET, backgroundColor: `${VIOLET}1F` } : undefined}
            >
              <Text
                className="text-lg font-bold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'], color: on ? VIOLET : undefined }}
              >
                {m}
              </Text>
              <Text className="text-[10px] text-secondary dark:text-dark-secondary">min</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>Objetivo</SectionTitle>
      <View className="flex-row flex-wrap gap-3">
        {GOAL_OPTIONS.map((g) => {
          const on = g.key === goal;
          const Icon = GOAL_ICONS[g.key];
          return (
            <Pressable
              key={g.key}
              accessibilityRole="button"
              onPress={() => {
                void Haptics.selectionAsync();
                setGoal(g.key);
              }}
              className={`min-h-[84px] basis-[47%] grow justify-between rounded-xl border p-3 ${
                on ? '' : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
              style={on ? { borderColor: VIOLET, backgroundColor: `${VIOLET}1F` } : undefined}
            >
              <Icon size={22} color={on ? VIOLET : c.textSecondary} />
              <Text
                className="text-base font-bold text-primary dark:text-dark-primary"
                style={on ? { color: VIOLET } : undefined}
              >
                {g.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>Equipo disponible</SectionTitle>
      <View className="gap-2">
        {EQUIPMENT.map(({ label, Icon }) => {
          const on = label === equipment;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={() => {
                void Haptics.selectionAsync();
                setEquipment(label);
              }}
              className={`min-h-[56px] flex-row items-center gap-3 rounded-xl border px-4 ${
                on ? '' : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
              style={on ? { borderColor: VIOLET, backgroundColor: `${VIOLET}1F` } : undefined}
            >
              <Icon size={20} color={on ? VIOLET : c.textSecondary} />
              <Text
                className="text-base font-semibold text-primary dark:text-dark-primary"
                style={on ? { color: VIOLET } : undefined}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>Enfoque prioritario</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {FOCUS.map((f) => {
          const on = f === focus;
          return (
            <Pressable
              key={f}
              accessibilityRole="button"
              onPress={() => {
                void Haptics.selectionAsync();
                setFocus(f);
              }}
              className={`min-h-[44px] items-center justify-center rounded-full border px-4 ${
                on ? '' : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
              style={on ? { borderColor: VIOLET, backgroundColor: `${VIOLET}1F` } : undefined}
            >
              <Text
                className="text-sm font-semibold text-primary dark:text-dark-primary"
                style={on ? { color: VIOLET } : undefined}
              >
                {f}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionTitle>Nota opcional</SectionTitle>
      <View className="mb-6 flex-row items-start gap-3 rounded-xl border border-border bg-card p-3 dark:border-dark-border dark:bg-dark-card">
        <Dumbbell size={18} color={c.textSecondary} />
        <TextInput
          value={notes}
          onChangeText={(t) => setNotes(t.slice(0, 200))}
          placeholder="Ej. Tengo molestia en el hombro derecho"
          placeholderTextColor={c.textSecondary}
          multiline
          className="min-h-[48px] flex-1 text-sm text-primary dark:text-dark-primary"
        />
      </View>
    </ScreenContainer>
  );
}
