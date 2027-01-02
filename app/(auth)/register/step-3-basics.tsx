import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Sparkles, User, UserRound } from 'lucide-react-native';
import { loginApi, registerApi } from '../../../src/api/auth.api';
import { extractApiErrorMessage } from '../../../src/api/client';
import { Button } from '../../../src/components/ui/Button';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { SelectCard } from '../../../src/components/ui/SelectCard';
import { WheelOption, WheelPicker } from '../../../src/components/ui/WheelPicker';
import {
  RegisterBasicsFormValues,
  registerBasicsSchema,
} from '../../../src/schemas/auth.schemas';
import { useAuthStore } from '../../../src/store/auth.store';
import { useOnboardingStore } from '../../../src/store/onboarding.store';
import { useFontScaleMultiplier } from '../../../src/store/settings.store';
import { useThemeColors } from '../../../src/store/theme.store';
import { Gender } from '../../../src/types/auth.types';
import { triggerHaptic } from '../../../src/utils/haptics';

const MONTH_OPTIONS: readonly WheelOption<number>[] = [
  { value: 1, label: 'ene' },
  { value: 2, label: 'feb' },
  { value: 3, label: 'mar' },
  { value: 4, label: 'abr' },
  { value: 5, label: 'may' },
  { value: 6, label: 'jun' },
  { value: 7, label: 'jul' },
  { value: 8, label: 'ago' },
  { value: 9, label: 'sep' },
  { value: 10, label: 'oct' },
  { value: 11, label: 'nov' },
  { value: 12, label: 'dic' },
];

const CURRENT_YEAR = new Date().getFullYear();
const MAX_BIRTH_YEAR = CURRENT_YEAR - 13;
const MIN_BIRTH_YEAR = 1940;

const YEAR_OPTIONS: readonly WheelOption<number>[] = Array.from(
  { length: MAX_BIRTH_YEAR - MIN_BIRTH_YEAR + 1 },
  (_, index) => {
    const year = MAX_BIRTH_YEAR - index;
    return { value: year, label: String(year) };
  },
);

const GENDER_OPTIONS: {
  value: Gender;
  title: string;
  description: string;
}[] = [
  { value: 'MALE', title: 'Masculino', description: 'Referencias fisiológicas masculinas' },
  { value: 'FEMALE', title: 'Femenino', description: 'Referencias fisiológicas femeninas' },
  { value: 'OTHER', title: 'Otro / Prefiero no decir', description: 'Sin preferencia específica' },
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function formatIsoDate(year: number, month: number, day: number): string {
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseInitialDate(raw: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (match) {
    const year = Math.max(MIN_BIRTH_YEAR, Math.min(MAX_BIRTH_YEAR, Number(match[1])));
    const month = Math.max(1, Math.min(12, Number(match[2])));
    const maxDay = getDaysInMonth(year, month);
    const day = Math.max(1, Math.min(maxDay, Number(match[3])));
    return { year, month, day };
  }
  return { year: 1998, month: 5, day: 20 };
}

export default function RegisterStep3BasicsScreen() {
  const themeColors = useThemeColors();
  const fontScale = useFontScaleMultiplier();
  const loginStore = useAuthStore((state) => state.login);
  const registerDraft = useOnboardingStore((state) => state.registerDraft);
  const updateRegisterDraft = useOnboardingStore((state) => state.updateRegisterDraft);
  const resetRegisterDraft = useOnboardingStore((state) => state.resetRegisterDraft);

  const initialParts = useMemo(
    () => parseInitialDate(registerDraft.birth_date),
    [registerDraft.birth_date],
  );

  const [birthYear, setBirthYear] = useState<number>(initialParts.year);
  const [birthMonth, setBirthMonth] = useState<number>(initialParts.month);
  const [birthDay, setBirthDay] = useState<number>(initialParts.day);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterBasicsFormValues>({
    resolver: zodResolver(registerBasicsSchema),
    defaultValues: {
      birth_date: formatIsoDate(initialParts.year, initialParts.month, initialParts.day),
      gender: registerDraft.gender,
    },
  });

  const dayOptions = useMemo<readonly WheelOption<number>[]>(() => {
    const maxDays = getDaysInMonth(birthYear, birthMonth);
    return Array.from({ length: maxDays }, (_, index) => {
      const day = index + 1;
      return { value: day, label: String(day).padStart(2, '0') };
    });
  }, [birthMonth, birthYear]);

  const syncDate = useCallback(
    (nextYear: number, nextMonth: number, nextDay: number) => {
      const maxDays = getDaysInMonth(nextYear, nextMonth);
      const clampedDay = Math.min(nextDay, maxDays);
      setBirthYear(nextYear);
      setBirthMonth(nextMonth);
      setBirthDay(clampedDay);
      setValue('birth_date', formatIsoDate(nextYear, nextMonth, clampedDay), {
        shouldValidate: true,
      });
    },
    [setValue],
  );

  const registerMutation = useMutation({
    mutationFn: async (values: RegisterBasicsFormValues) => {
      const roleCode = registerDraft.role_code ?? 'CLI';
      const registerRes = await registerApi({
        first_name: registerDraft.first_name,
        last_name: registerDraft.last_name,
        email: registerDraft.email,
        password: registerDraft.password,
        birth_date: values.birth_date,
        role_code: roleCode,
        ...(values.gender ? { gender: values.gender } : {}),
      });

      if (registerRes.token) {
        const user = await loginStore(registerRes.token, registerRes.user);
        return { authenticated: true as const, user };
      }

      try {
        const loginRes = await loginApi({
          email: registerDraft.email,
          password: registerDraft.password,
        });
        const user = await loginStore(loginRes.token, loginRes.user);
        return { authenticated: true as const, user };
      } catch {
        return {
          authenticated: false as const,
          message:
            registerRes.message ??
            'Cuenta creada correctamente. Ahora puedes iniciar sesión.',
        };
      }
    },
    onSuccess: (result) => {
      setServerError(null);
      resetRegisterDraft();
      triggerHaptic('success');

      if (!result.authenticated) {
        setFallbackMessage(result.message);
      }
    },
    onError: (error: unknown) => {
      triggerHaptic('error');
      setServerError(extractApiErrorMessage(error));
    },
  });

  const onSubmit = (values: RegisterBasicsFormValues) => {
    setServerError(null);
    setFallbackMessage(null);
    updateRegisterDraft({
      birth_date: values.birth_date,
      gender: values.gender,
    });
    registerMutation.mutate(values);
  };

  return (
    <ScreenContainer
      header={<OnboardingHeader currentStep={3} totalSteps={3} />}
      footer={
        fallbackMessage ? (
          <Button
            title="Ir a iniciar sesión"
            onPress={() => router.replace('/(auth)/login')}
          />
        ) : (
          <View className="gap-2.5">
            <PrivacyNotice />
            <Button
              title="Crear cuenta"
              haptic
              loading={registerMutation.isPending}
              onPress={() => void handleSubmit(onSubmit)()}
            />
          </View>
        )
      }
    >
      <View className="flex-1 justify-between pt-1">
        <View className="gap-4">
          <View className="gap-1.5">
            <Text
              style={{ fontSize: Math.round(28 * fontScale), lineHeight: Math.round(34 * fontScale) }}
              className="font-bold tracking-tight text-primary dark:text-dark-primary"
            >
              Tus datos básicos
            </Text>
            <Text
              style={{ fontSize: Math.round(14 * fontScale), lineHeight: Math.round(20 * fontScale) }}
              className="text-secondary dark:text-dark-secondary"
            >
              Selecciona tu fecha de nacimiento y género para personalizar tus referencias.
            </Text>
          </View>

          {serverError ? (
            <View className="rounded-xl border border-danger/40 bg-danger/10 p-3">
              <Text className="text-sm leading-5 text-danger">{serverError}</Text>
            </View>
          ) : null}

          {fallbackMessage ? (
            <View className="rounded-xl border border-success/40 bg-success/10 p-3.5">
              <Text className="text-sm font-medium leading-5 text-success">{fallbackMessage}</Text>
            </View>
          ) : null}

          <View className="gap-2">
            <Text className="text-sm font-medium text-primary dark:text-dark-primary">
              Fecha de nacimiento
            </Text>
            <View className="flex-row gap-2.5">
              <WheelPicker
                label="Día"
                options={dayOptions}
                value={birthDay}
                onChange={(nextDay) => syncDate(birthYear, birthMonth, nextDay)}
              />
              <WheelPicker
                label="Mes"
                options={MONTH_OPTIONS}
                value={birthMonth}
                tabular={false}
                onChange={(nextMonth) => syncDate(birthYear, nextMonth, birthDay)}
              />
              <WheelPicker
                label="Año"
                options={YEAR_OPTIONS}
                value={birthYear}
                onChange={(nextYear) => syncDate(nextYear, birthMonth, birthDay)}
              />
            </View>
            {errors.birth_date?.message ? (
              <Text className="text-xs font-medium text-danger">{errors.birth_date.message}</Text>
            ) : null}
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-medium text-primary dark:text-dark-primary">
                Género
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">Opcional</Text>
            </View>

            <Controller
              control={control}
              name="gender"
              render={({ field: { onChange, value } }) => (
                <View className="gap-2.5">
                  {GENDER_OPTIONS.map((option) => {
                    const selected = value === option.value;
                    const iconColor = selected ? themeColors.accent : themeColors.textSecondary;
                    return (
                      <SelectCard
                        key={option.value}
                        title={option.title}
                        description={option.description}
                        selected={selected}
                        className="py-3"
                        onPress={() => onChange(selected ? undefined : option.value)}
                        icon={
                          option.value === 'MALE' ? (
                            <User size={20} color={iconColor} />
                          ) : option.value === 'FEMALE' ? (
                            <UserRound size={20} color={iconColor} />
                          ) : (
                            <Sparkles size={20} color={iconColor} />
                          )
                        }
                      />
                    );
                  })}
                </View>
              )}
            />
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}
