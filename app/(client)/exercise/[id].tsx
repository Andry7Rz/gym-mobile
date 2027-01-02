import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Href, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ArrowLeft, Pause, Play, VideoOff } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useExercise } from '../../../src/api/exercise.queries';
import { Card } from '../../../src/components/ui/Card';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { Badge } from '../../../src/components/ui/Badge';
import { useThemeColors } from '../../../src/store/theme.store';
import { getCachedVideoUri } from '../../../src/utils/cacheManager';
import { triggerHaptic } from '../../../src/utils/haptics';
import {
  difficultyInfo,
  formatEnum,
  muscleGroupLabel,
  parseInstructions,
} from '../../../src/components/workouts/exercise.utils';

function VideoHero({ url }: { url: string }) {
  const c = useThemeColors();
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getCachedVideoUri(url).then((uri) => {
      if (active) setResolvedUrl(uri);
    });
    return () => {
      active = false;
    };
  }, [url]);

  const player = useVideoPlayer(resolvedUrl ?? url, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });

  if (status === 'error') {
    return <VideoPlaceholder text="No se pudo reproducir el video" />;
  }

  return (
    <View
      className="overflow-hidden rounded-2xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
      style={{ aspectRatio: 16 / 10 }}
    >
      <VideoView
        player={player}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        nativeControls={false}
        allowsPictureInPicture={false}
      />
      {status === 'loading' ? (
        <View className="absolute inset-0 items-center justify-center bg-card/70 dark:bg-dark-card/70">
          <ActivityIndicator color={c.accent} />
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pausar' : 'Reproducir'}
        onPress={() => {
          triggerHaptic('selection');
          if (isPlaying) player.pause();
          else player.play();
        }}
        className="absolute bottom-3 right-3 h-10 w-10 items-center justify-center rounded-full border border-border bg-card/90 dark:border-dark-border dark:bg-dark-card/90"
      >
        {isPlaying ? <Pause size={18} color={c.textPrimary} /> : <Play size={18} color={c.textPrimary} />}
      </Pressable>
    </View>
  );
}

function VideoPlaceholder({ text = 'Video no disponible' }: { text?: string }) {
  const c = useThemeColors();
  return (
    <View
      className="items-center justify-center gap-2 rounded-2xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
      style={{ aspectRatio: 16 / 10 }}
    >
      <VideoOff size={28} color={c.textSecondary} />
      <Text className="text-sm text-secondary dark:text-dark-secondary">{text}</Text>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Card className="w-[48.5%] gap-1 p-3">
      <Text className="text-xs text-secondary dark:text-dark-secondary">{label}</Text>
      <Text className="text-sm font-bold text-primary dark:text-dark-primary">{value}</Text>
    </Card>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      className="mb-3 text-xs font-bold uppercase text-secondary dark:text-dark-secondary"
      style={{ letterSpacing: 1 }}
    >
      {children}
    </Text>
  );
}

export default function ExerciseDetailScreen() {
  const c = useThemeColors();
  const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string | string[] }>();
  const { data: exercise, isLoading, isError, refetch, isRefetching } = useExercise(id);

  const rawReturnTo = Array.isArray(returnTo) ? returnTo[0] : returnTo;
  const targetRoute = (
    rawReturnTo && rawReturnTo.trim().length > 0 ? rawReturnTo : '/(client)/workouts'
  ) as Href;

  const goBack = useCallback(() => {
    triggerHaptic('selection');
    router.navigate(targetRoute);
  }, [targetRoute]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  const diff = difficultyInfo(exercise?.difficulty, exercise?.difficulty_level);
  const steps = parseInstructions(exercise?.instructions);

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-dark-background">
      <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={goBack}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-70 dark:border-dark-border dark:bg-dark-card"
        >
          <ArrowLeft size={20} color={c.textPrimary} />
        </Pressable>
        {exercise ? <Badge label={muscleGroupLabel(exercise.muscle_group)} tone="accent" /> : null}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-5 pb-10 pt-3"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={c.accent}
            colors={[c.accent]}
          />
        }
      >
        {isLoading ? (
          <View className="gap-5">
            <Skeleton height={200} />
            <Skeleton width="70%" height={28} />
            <Skeleton width="40%" height={16} />
            <Skeleton height={120} />
          </View>
        ) : isError || !exercise ? (
          <Card className="items-center gap-3 py-10">
            <Text className="text-lg font-bold text-primary dark:text-dark-primary">
              No se pudo cargar el ejercicio
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void refetch()}
              className="min-h-[48px] items-center justify-center rounded-xl border border-border px-5 dark:border-dark-border"
            >
              <Text className="text-sm font-semibold text-accent dark:text-dark-accent">Reintentar</Text>
            </Pressable>
          </Card>
        ) : (
          <>
            {exercise.video_url ? <VideoHero url={exercise.video_url} /> : <VideoPlaceholder />}

            <View className="gap-1">
              <Text
                className="font-bold text-primary dark:text-dark-primary"
                style={{ fontSize: 25, lineHeight: 31 }}
              >
                {exercise.name}
              </Text>
              {exercise.primary_muscle ? (
                <Text className="text-base font-semibold text-accent dark:text-dark-accent">
                  {exercise.primary_muscle}
                </Text>
              ) : null}
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-3">
              <Fact label="Equipo" value={formatEnum(exercise.equipment)} />
              <Fact label="Dificultad" value={diff?.label ?? '—'} />
              <Fact label="Patrón" value={formatEnum(exercise.movement_pattern)} />
              <Fact label="Objetivo" value={formatEnum(exercise.purpose)} />
            </View>

            {exercise.description ? (
              <View>
                <SectionTitle>Descripción</SectionTitle>
                <Text className="text-secondary dark:text-dark-secondary" style={{ fontSize: 15, lineHeight: 22 }}>
                  {exercise.description}
                </Text>
              </View>
            ) : null}

            {steps.length > 0 ? (
              <View>
                <SectionTitle>Cómo se ejecuta</SectionTitle>
                <View className="gap-4">
                  {steps.map((step, i) => (
                    <View key={`${i}-${step}`} className="flex-row items-start gap-3">
                      <View className="h-7 w-7 items-center justify-center rounded-full bg-accent dark:bg-dark-accent">
                        <Text
                          className="text-xs font-bold text-white dark:text-dark-background"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {i + 1}
                        </Text>
                      </View>
                      <Text
                        className="flex-1 text-primary dark:text-dark-primary"
                        style={{ fontSize: 15, lineHeight: 22 }}
                      >
                        {step}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
