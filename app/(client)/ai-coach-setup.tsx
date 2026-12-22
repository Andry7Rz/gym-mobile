import { Pressable, Text, View } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Dumbbell, House, Sparkles, User } from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import { useAiConsult } from '../../src/api/home.queries';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { SelectCard } from '../../src/components/ui/SelectCard';
import { useAuthStore } from '../../src/store/auth.store';
import { useCoachStore } from '../../src/store/coach.store';
import { useThemeColors } from '../../src/store/theme.store';
import { AiPreferences } from '../../src/types/home.types';

const DAYS = [2, 3, 4, 5, 6];
const EQUIPMENT = ['Gimnasio completo', 'Mancuernas en casa', 'Peso corporal'];
const FOCUS = ['Fuerza', 'Hipertrofia', 'Pérdida de grasa', 'Salud general'];

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

function humanize(key: string): string {
  return key.replace(/_/g, ' ').replace(/^./, (m) => m.toUpperCase());
}

function Block({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return <Text className="text-sm leading-5 text-primary dark:text-dark-primary">{String(value)}</Text>;
  }
  if (Array.isArray(value)) {
    return (
      <View className="gap-2">
        {value.map((item, i) => (
          <View
            key={i}
            className={
              typeof item === 'object'
                ? 'gap-1 rounded-lg border border-border p-3 dark:border-dark-border'
                : ''
            }
          >
            <Block value={item} depth={depth + 1} />
          </View>
        ))}
      </View>
    );
  }
  if (isRec(value)) {
    return (
      <View className="gap-2">
        {Object.entries(value).map(([k, v]) => (
          <View key={k} className="gap-0.5">
            <Text
              className={`font-semibold ${
                depth === 0
                  ? 'text-base text-accent dark:text-dark-accent'
                  : 'text-xs text-secondary dark:text-dark-secondary'
              }`}
            >
              {humanize(k)}
            </Text>
            <Block value={v} depth={depth + 1} />
          </View>
        ))}
      </View>
    );
  }
  return null;
}

/** Extrae el contenido útil de la respuesta de Gemini. */
function extractContent(raw: unknown): unknown {
  if (isRec(raw)) {
    for (const k of ['response', 'result', 'routine', 'answer', 'content']) {
      if (raw[k] !== undefined && raw[k] !== null) {
        const inner = raw[k];
        if (typeof inner === 'string') {
          try {
            const parsed: unknown = JSON.parse(inner);
            if (typeof parsed === 'object' && parsed !== null) return parsed;
          } catch {
            // texto plano
          }
        }
        return inner;
      }
    }
  }
  return raw;
}

export default function AiCoachSetupScreen() {
  const c = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const setAiCoach = useCoachStore((s) => s.setAiCoach);
  const saved = useCoachStore((s) => s.aiPreferences);
  const consult = useAiConsult();

  const [days, setDays] = useState(saved?.daysPerWeek ?? 4);
  const [equipment, setEquipment] = useState(saved?.equipment ?? EQUIPMENT[0]);
  const [focus, setFocus] = useState(saved?.focusArea ?? FOCUS[1]);
  const [notes, setNotes] = useState(saved?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<unknown>(null);

  const tap = () => Haptics.selectionAsync().catch(() => undefined);

  const confirm = () => {
    setError(null);
    const prefs: AiPreferences = { daysPerWeek: days, equipment, focusArea: focus, notes: notes.trim() };
    const profile = user?.client_profile;
    const prompt = [
      'Genera una rutina de entrenamiento personalizada.',
      `Días por semana: ${days}.`,
      `Equipo disponible: ${equipment}.`,
      `Enfoque principal: ${focus}.`,
      profile?.experience_level ? `Nivel de experiencia: ${profile.experience_level}.` : null,
      profile?.primary_goal ? `Objetivo del perfil: ${profile.primary_goal}.` : null,
      profile?.medical_condition ? `Condición médica: ${profile.medical_condition}.` : null,
      prefs.notes ? `Notas del usuario: ${prefs.notes}.` : null,
      'Responde en español con una rutina estructurada por días, con ejercicios, series y repeticiones.',
    ]
      .filter(Boolean)
      .join('\n');

    consult.mutate(
      { request_type: 'GENERATE_ROUTINE', prompt },
      {
        onSuccess: (data) => {
          setAiCoach(true, prefs);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
          setResult(extractContent(data));
        },
        onError: (e) => setError(extractApiErrorMessage(e)),
      },
    );
  };

  const Header = (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={() => router.back()}
        className="mb-4 h-12 w-12 items-center justify-center rounded-xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
      >
        <ArrowLeft size={20} color={c.textPrimary} />
      </Pressable>
    </>
  );

  if (result !== null) {
    return (
      <ScreenContainer scroll>
        {Header}
        <View className="mb-5 gap-2">
          <View className="h-12 w-12 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
            <Sparkles size={24} color={c.accent} />
          </View>
          <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Tu rutina está lista</Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Guardada en tu historial de IA. Tu Coach IA ya está activo en Inicio.
          </Text>
        </View>
        <Card className="mb-5">
          <Block value={result} />
        </Card>
        <View className="gap-2">
          <Button title="Ir a Inicio" haptic onPress={() => router.replace('/(client)')} />
          <Button title="Ver en Asistente" variant="secondary" onPress={() => router.replace('/(client)/ai')} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      footer={<Button title="Generar mi rutina" haptic loading={consult.isPending} onPress={confirm} />}
    >
      {Header}
      <View className="mb-6 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Configura tu Coach IA</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Cuéntanos cómo quieres entrenar y generaremos tu rutina.
        </Text>
      </View>

      <Text className="mb-2 text-sm font-semibold text-primary dark:text-dark-primary">Días por semana</Text>
      <View className="mb-6 flex-row gap-2">
        {DAYS.map((d) => {
          const active = d === days;
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              onPress={() => {
                tap();
                setDays(d);
              }}
              className={`min-h-[52px] flex-1 items-center justify-center rounded-xl border-[1.5px] ${
                active
                  ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                  : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
            >
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className={`text-lg font-bold ${
                  active ? 'text-accent dark:text-dark-accent' : 'text-primary dark:text-dark-primary'
                }`}
              >
                {d}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mb-2 text-sm font-semibold text-primary dark:text-dark-primary">Lugar / equipo</Text>
      <View className="mb-6 gap-2">
        {EQUIPMENT.map((e, i) => (
          <SelectCard
            key={e}
            title={e}
            selected={e === equipment}
            icon={i === 0 ? <Dumbbell size={20} color={c.textSecondary} /> : i === 1 ? <House size={20} color={c.textSecondary} /> : <User size={20} color={c.textSecondary} />}
            onPress={() => {
              tap();
              setEquipment(e);
            }}
          />
        ))}
      </View>

      <Text className="mb-2 text-sm font-semibold text-primary dark:text-dark-primary">Enfoque principal</Text>
      <View className="mb-6 gap-2">
        {FOCUS.map((f) => (
          <SelectCard
            key={f}
            title={f}
            selected={f === focus}
            onPress={() => {
              tap();
              setFocus(f);
            }}
          />
        ))}
      </View>

      <Input
        label="Nota opcional"
        value={notes}
        onChangeText={setNotes}
        multiline
        maxLength={300}
        placeholder="Lesiones, preferencias, ejercicios que evitar…"
      />
      {error ? <Text className="mt-3 text-sm font-medium text-danger">{error}</Text> : null}
    </ScreenContainer>
  );
}
