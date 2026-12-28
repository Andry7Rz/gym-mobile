import { useEffect, useRef, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Check, Copy, KeyRound, Share2 } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';
import { Card } from '../ui/Card';

interface InviteCodeCardProps {
  inviteCode?: string | null;
  compact?: boolean;
}

export function InviteCodeCard({ inviteCode, compact = false }: InviteCodeCardProps) {
  const c = useThemeColors();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const code = inviteCode?.trim() || null;

  const handleCopy = async () => {
    if (!code) return;
    try {
      await Clipboard.setStringAsync(code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    }
  };

  const handleShare = async () => {
    if (!code) return;
    Haptics.selectionAsync().catch(() => undefined);
    try {
      await Share.share({
        message: `Únete a entrenar conmigo en GymLab usando mi código: ${code}`,
      });
    } catch {
      // Usuario canceló o sistema no disponible
    }
  };

  return (
    <Card className={compact ? 'gap-3.5 p-4' : 'gap-4 p-5'}>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
            <KeyRound size={17} color={c.accent} />
          </View>
          <View className="gap-0.5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Tu código de invitación
            </Text>
            <Text
              selectable
              style={{ fontVariant: ['tabular-nums'], letterSpacing: 1.2 }}
              className="text-2xl font-extrabold text-primary dark:text-dark-primary"
            >
              {code ?? 'COACH-XXXX'}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-row gap-2.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copiar código de invitación"
          disabled={!code}
          onPress={() => void handleCopy()}
          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border px-3.5 active:scale-[0.98] active:opacity-85 ${
            copied
              ? 'border-success/50 bg-success/10'
              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
          } ${!code ? 'opacity-50' : ''}`}
        >
          {copied ? (
            <Check size={16} color={c.success} strokeWidth={2.5} />
          ) : (
            <Copy size={16} color={c.textPrimary} />
          )}
          <Text
            className={`text-sm font-semibold ${
              copied ? 'text-success' : 'text-primary dark:text-dark-primary'
            }`}
          >
            {copied ? 'Copiado ✓' : 'Copiar'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Compartir código de invitación"
          disabled={!code}
          onPress={() => void handleShare()}
          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-3.5 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent ${
            !code ? 'opacity-50' : ''
          }`}
        >
          <Share2 size={16} color={c.accentForeground} />
          <Text
            style={{ color: c.accentForeground }}
            className="text-sm font-bold tracking-tight"
          >
            Compartir
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}
