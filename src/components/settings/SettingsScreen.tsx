import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleHelp,
  Contrast,
  Eye,
  FileText,
  HardDrive,
  KeyRound,
  LifeBuoy,
  LogOut,
  Moon,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Type,
  UserPen,
  Vibrate,
} from 'lucide-react-native';
import { useAuthStore } from '../../store/auth.store';
import {
  DefaultRestSeconds,
  FontScaleMode,
  useFontScaleMultiplier,
  useSettingsStore,
  WeightUnit,
} from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { THEME_PALETTE_LIST, ThemeMode } from '../../theme/colors';
import { RoleCode } from '../../types/auth.types';
import {
  clearDeviceCache,
  DeviceCacheStats,
  getDeviceCacheStats,
} from '../../utils/cacheManager';
import { triggerHaptic } from '../../utils/haptics';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ScreenContainer } from '../ui/ScreenContainer';
import { ChangePasswordModal, DeleteAccountModal } from './AccountModals';
import { FaqModal, LegalModal, SupportReportsModal } from './SupportAndInfoModals';

function SectionHeader({ title }: { title: string }) {
  const scale = useFontScaleMultiplier();
  return (
    <Text
      style={{ fontSize: Math.round(12 * scale), letterSpacing: 0.7 }}
      className="px-1 font-semibold uppercase text-secondary dark:text-dark-secondary"
    >
      {title}
    </Text>
  );
}

function SettingRow({
  icon,
  label,
  subtitle,
  right,
  onPress,
  danger = false,
  first = false,
}: {
  icon: ReactNode;
  label: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  first?: boolean;
}) {
  const themeColors = useThemeColors();
  const scale = useFontScaleMultiplier();

  const content = (
    <View
      className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 ${
        first ? '' : 'border-t border-border dark:border-dark-border'
      }`}
    >
      <View
        className={`h-9 w-9 items-center justify-center rounded-xl ${
          danger ? 'bg-danger/10' : 'bg-accent/10 dark:bg-dark-accent/15'
        }`}
      >
        {icon}
      </View>
      <View className="flex-1 gap-0.5">
        <Text
          style={{ fontSize: Math.round(15 * scale) }}
          className={`font-semibold ${
            danger ? 'text-danger' : 'text-primary dark:text-dark-primary'
          }`}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text
            style={{ fontSize: Math.round(12 * scale) }}
            className="text-secondary dark:text-dark-secondary"
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <ChevronRight size={18} color={themeColors.textSecondary} /> : null)}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        triggerHaptic('selection');
        onPress();
      }}
      className="active:opacity-75"
    >
      {content}
    </Pressable>
  );
}

function SegmentedPills<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <View className="flex-row rounded-xl border border-border bg-background p-0.5 dark:border-dark-border dark:bg-dark-background">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              triggerHaptic('selection');
              onChange(opt.value);
            }}
            className={`min-h-[34px] items-center justify-center rounded-lg px-3 ${
              active ? 'bg-accent dark:bg-dark-accent' : ''
            }`}
          >
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className={`text-xs font-bold ${
                active ? 'text-white' : 'text-secondary dark:text-dark-secondary'
              }`}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SettingsScreen({ role }: { role: RoleCode }) {
  const themeColors = useThemeColors();
  const scale = useFontScaleMultiplier();
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);

  const themePalette = useSettingsStore((s) => s.themePalette);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const weightUnit = useSettingsStore((s) => s.weightUnit);
  const defaultRestSeconds = useSettingsStore((s) => s.defaultRestSeconds);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const keepScreenAwake = useSettingsStore((s) => s.keepScreenAwake);
  const fontScale = useSettingsStore((s) => s.fontScale);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const highContrast = useSettingsStore((s) => s.highContrast);

  const setThemePalette = useSettingsStore((s) => s.setThemePalette);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setWeightUnit = useSettingsStore((s) => s.setWeightUnit);
  const setDefaultRestSeconds = useSettingsStore((s) => s.setDefaultRestSeconds);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);
  const setKeepScreenAwake = useSettingsStore((s) => s.setKeepScreenAwake);
  const setFontScale = useSettingsStore((s) => s.setFontScale);
  const setReduceMotion = useSettingsStore((s) => s.setReduceMotion);
  const setHighContrast = useSettingsStore((s) => s.setHighContrast);

  const [cacheStats, setCacheStats] = useState<DeviceCacheStats | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [legalModalKind, setLegalModalKind] = useState<'terms' | 'privacy' | null>(null);

  const refreshCacheStats = useCallback(async () => {
    const stats = await getDeviceCacheStats();
    setCacheStats(stats);
  }, []);

  useEffect(() => {
    let active = true;
    void getDeviceCacheStats().then((stats) => {
      if (active) setCacheStats(stats);
    });
    return () => {
      active = false;
    };
  }, []);

  const profileRoute =
    role === 'ADM'
      ? '/(admin)/profile'
      : role === 'TRN'
        ? '/(trainer)/profile'
        : '/(client)/profile';

  const handleClearCache = () => {
    triggerHaptic('light');
    Alert.alert(
      'Limpiar caché del dispositivo',
      'Se borrarán los videos descargados y los datos temporales. Tu sesión y tus preferencias no se verán afectadas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setClearingCache(true);
              await clearDeviceCache(queryClient);
              await refreshCacheStats();
              setClearingCache(false);
              triggerHaptic('success');
            })();
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    triggerHaptic('light');
    Alert.alert('Cerrar sesión', '¿Seguro que deseas salir de tu cuenta en GymLab?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión',
        style: 'destructive',
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  const switchTrackColor = {
    false: themeColors.border,
    true: themeColors.accent,
  };

  return (
    <ScreenContainer
      scroll
      className="gap-6 pb-10"
      header={
        <View className="flex-row items-center gap-3 pb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={() => {
              triggerHaptic('selection');
              router.back();
            }}
            className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-card active:opacity-75 dark:border-dark-border dark:bg-dark-card"
          >
            <ArrowLeft size={20} color={themeColors.textPrimary} />
          </Pressable>
          <Text
            style={{ fontSize: Math.round(24 * scale) }}
            className="flex-1 font-bold tracking-tight text-primary dark:text-dark-primary"
          >
            Configuración
          </Text>
        </View>
      }
    >
      {/* 1. Cuenta */}
      <View className="gap-2">
        <SectionHeader title="Cuenta" />
        <Card className="overflow-hidden p-0">
          <SettingRow
            first
            icon={<UserPen size={18} color={themeColors.accent} />}
            label="Editar perfil"
            subtitle="Nombre, avatar y datos personales"
            onPress={() => router.push(profileRoute)}
          />
          <SettingRow
            icon={<KeyRound size={18} color={themeColors.accent} />}
            label="Cambiar contraseña"
            subtitle="Actualiza tu clave de acceso"
            onPress={() => setPasswordModalOpen(true)}
          />
          <SettingRow
            danger
            icon={<Trash2 size={18} color={themeColors.danger} />}
            label="Eliminar cuenta"
            subtitle="Desactivar permanentemente tu cuenta"
            onPress={() => setDeleteModalOpen(true)}
          />
        </Card>
      </View>

      {/* 2. Apariencia */}
      <View className="gap-2">
        <SectionHeader title="Apariencia" />
        <Card className="gap-4 p-4">
          {/* Selector Claro / Oscuro */}
          <View className="flex-row rounded-2xl border border-border bg-background p-1 dark:border-dark-border dark:bg-dark-background">
            {(
              [
                { key: 'light' as ThemeMode, label: 'Claro', icon: Sun },
                { key: 'dark' as ThemeMode, label: 'Oscuro', icon: Moon },
              ] as const
            ).map((opt) => {
              const active = themeMode === opt.key;
              const Icon = opt.icon;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    triggerHaptic('selection');
                    setThemeMode(opt.key);
                  }}
                  className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-xl ${
                    active ? 'bg-accent dark:bg-dark-accent' : ''
                  }`}
                >
                  <Icon
                    size={16}
                    color={active ? '#FFFFFF' : themeColors.textSecondary}
                  />
                  <Text
                    className={`text-sm font-bold ${
                      active
                        ? 'text-white'
                        : 'text-secondary dark:text-dark-secondary'
                    }`}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 5 paletas de color */}
          <View className="gap-2.5">
            <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
              Paleta de color
            </Text>
            <View className="flex-row justify-between gap-1.5">
              {THEME_PALETTE_LIST.map((item) => {
                const selected = themePalette === item.id;
                const swatch =
                  themeMode === 'dark' ? item.swatchDark : item.swatchLight;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Tema ${item.name}`}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      triggerHaptic('light');
                      setThemePalette(item.id);
                    }}
                    className={`flex-1 items-center gap-1.5 rounded-2xl border py-2.5 active:opacity-80 ${
                      selected
                        ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                        : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                    }`}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: swatch,
                      }}
                      className="items-center justify-center"
                    >
                      {selected ? (
                        <Check size={16} color="#FFFFFF" strokeWidth={3} />
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={1}
                      className={`text-[11px] font-semibold ${
                        selected
                          ? 'text-accent dark:text-dark-accent'
                          : 'text-secondary dark:text-dark-secondary'
                      }`}
                    >
                      {item.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Card>
      </View>

      {/* 3. Entrenamiento (solo CLI y TRN) */}
      {role === 'CLI' || role === 'TRN' ? (
        <View className="gap-2">
          <SectionHeader title="Entrenamiento" />
          <Card className="overflow-hidden p-0">
            <SettingRow
              first
              icon={<Scale size={18} color={themeColors.accent} />}
              label="Unidad de peso"
              right={
                <SegmentedPills<WeightUnit>
                  options={[
                    { value: 'kg', label: 'kg' },
                    { value: 'lb', label: 'lb' },
                  ]}
                  value={weightUnit}
                  onChange={setWeightUnit}
                />
              }
            />
            <SettingRow
              icon={<Timer size={18} color={themeColors.accent} />}
              label="Descanso por defecto"
              right={
                <SegmentedPills<DefaultRestSeconds>
                  options={[
                    { value: 60, label: '60s' },
                    { value: 90, label: '90s' },
                    { value: 120, label: '120s' },
                  ]}
                  value={defaultRestSeconds}
                  onChange={setDefaultRestSeconds}
                />
              }
            />
            <SettingRow
              icon={<Vibrate size={18} color={themeColors.accent} />}
              label="Vibración háptica"
              subtitle="Respuesta táctil en botones y acciones"
              right={
                <Switch
                  value={hapticsEnabled}
                  onValueChange={(val) => {
                    setHapticsEnabled(val);
                    if (val) triggerHaptic('selection');
                  }}
                  trackColor={switchTrackColor}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <SettingRow
              icon={<Smartphone size={18} color={themeColors.accent} />}
              label="Mantener pantalla activa"
              subtitle="Evita que se bloquee mientras entrenas"
              right={
                <Switch
                  value={keepScreenAwake}
                  onValueChange={(val) => {
                    triggerHaptic('selection');
                    setKeepScreenAwake(val);
                  }}
                  trackColor={switchTrackColor}
                  thumbColor="#FFFFFF"
                />
              }
            />
          </Card>
        </View>
      ) : null}

      {/* 4. Almacenamiento y Caché */}
      <View className="gap-2">
        <SectionHeader title="Almacenamiento y caché" />
        <Card className="gap-3.5 p-4">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
              <HardDrive size={19} color={themeColors.accent} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                Caché local del dispositivo
              </Text>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-xs text-secondary dark:text-dark-secondary"
              >
                {cacheStats
                  ? cacheStats.summaryLabel
                  : 'Calculando espacio utilizado...'}
              </Text>
            </View>
          </View>
          <Button
            title="Limpiar caché del dispositivo"
            variant="secondary"
            loading={clearingCache}
            onPress={handleClearCache}
            className="min-h-[48px]"
          />
        </Card>
      </View>

      {/* 5. Accesibilidad */}
      <View className="gap-2">
        <SectionHeader title="Accesibilidad" />
        <Card className="overflow-hidden p-0">
          <SettingRow
            first
            icon={<Type size={18} color={themeColors.accent} />}
            label="Tamaño de texto"
            right={
              <SegmentedPills<FontScaleMode>
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'large', label: 'Grande' },
                ]}
                value={fontScale}
                onChange={setFontScale}
              />
            }
          />
          <SettingRow
            icon={<Sparkles size={18} color={themeColors.accent} />}
            label="Reducir animaciones"
            subtitle="Transiciones más simples entre pantallas"
            right={
              <Switch
                value={reduceMotion}
                onValueChange={(val) => {
                  triggerHaptic('selection');
                  setReduceMotion(val);
                }}
                trackColor={switchTrackColor}
                thumbColor="#FFFFFF"
              />
            }
          />
          <SettingRow
            icon={<Contrast size={18} color={themeColors.accent} />}
            label="Alto contraste"
            subtitle="Refuerza bordes y textos secundarios"
            right={
              <Switch
                value={highContrast}
                onValueChange={(val) => {
                  triggerHaptic('selection');
                  setHighContrast(val);
                }}
                trackColor={switchTrackColor}
                thumbColor="#FFFFFF"
              />
            }
          />
        </Card>
      </View>

      {/* 6. Ayuda y Soporte */}
      <View className="gap-2">
        <SectionHeader title="Ayuda y soporte" />
        <Card className="overflow-hidden p-0">
          <SettingRow
            first
            icon={<LifeBuoy size={18} color={themeColors.accent} />}
            label="Reportar un problema"
            subtitle="Enviar incidencia o ver mis reportes"
            onPress={() => setSupportModalOpen(true)}
          />
          <SettingRow
            icon={<CircleHelp size={18} color={themeColors.accent} />}
            label="Preguntas frecuentes (FAQ)"
            subtitle="Guía rápida de GymLab"
            onPress={() => setFaqModalOpen(true)}
          />
        </Card>
      </View>

      {/* 7. Legal e Información */}
      <View className="gap-2">
        <SectionHeader title="Legal e información" />
        <Card className="overflow-hidden p-0">
          <SettingRow
            first
            icon={<FileText size={18} color={themeColors.accent} />}
            label="Términos y Condiciones"
            onPress={() => setLegalModalKind('terms')}
          />
          <SettingRow
            icon={<ShieldCheck size={18} color={themeColors.accent} />}
            label="Política de Privacidad"
            onPress={() => setLegalModalKind('privacy')}
          />
          <SettingRow
            icon={<Eye size={18} color={themeColors.accent} />}
            label="GymLab"
            subtitle="Versión 1.0.0"
          />
        </Card>
      </View>

      {/* 8. Sesión */}
      <View className="gap-2">
        <SectionHeader title="Sesión" />
        <Pressable
          accessibilityRole="button"
          onPress={handleLogout}
          className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 active:opacity-80"
        >
          <LogOut size={18} color={themeColors.danger} />
          <Text className="text-base font-bold text-danger">Cerrar sesión</Text>
        </Pressable>
      </View>

      {/* Modales */}
      <ChangePasswordModal
        visible={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
      <DeleteAccountModal
        visible={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
      />
      <SupportReportsModal
        visible={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
      />
      <FaqModal visible={faqModalOpen} onClose={() => setFaqModalOpen(false)} />
      <LegalModal
        kind={legalModalKind}
        onClose={() => setLegalModalKind(null)}
      />
    </ScreenContainer>
  );
}
