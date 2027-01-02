import { Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Check, Circle } from 'lucide-react-native';
import { Button } from '../../../src/components/ui/Button';
import { Input } from '../../../src/components/ui/Input';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import {
  RegisterAccountFormValues,
  registerAccountSchema,
} from '../../../src/schemas/auth.schemas';
import { useOnboardingStore } from '../../../src/store/onboarding.store';
import { useFontScaleMultiplier } from '../../../src/store/settings.store';
import { useThemeColors } from '../../../src/store/theme.store';

function PasswordRequirements({ password }: { password: string }) {
  const themeColors = useThemeColors();
  const hasMinLength = password.length >= 6;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);
  const isStrong = password.length >= 8 && hasLetterAndNumber;

  const strengthLevel = !password
    ? 0
    : isStrong
      ? 3
      : hasMinLength
        ? 2
        : 1;

  const strengthColor =
    strengthLevel === 3
      ? 'bg-success'
      : strengthLevel === 2
        ? 'bg-warning'
        : 'bg-danger';

  const items = [
    { label: 'Mínimo 6 caracteres (obligatorio)', met: hasMinLength },
    { label: 'Combina letras y números (recomendado)', met: hasLetterAndNumber },
  ];

  return (
    <View className="gap-2.5 rounded-xl border border-border bg-card p-3.5 dark:border-dark-border dark:bg-dark-card">
      <View className="flex-row gap-1.5">
        {[1, 2, 3].map((segment) => (
          <View
            key={segment}
            className={`h-1 flex-1 rounded-full ${
              strengthLevel >= segment
                ? strengthColor
                : 'bg-border dark:bg-dark-border'
            }`}
          />
        ))}
      </View>

      <View className="gap-1.5">
        {items.map((item) => (
          <View key={item.label} className="flex-row items-center gap-2">
            {item.met ? (
              <Check size={14} strokeWidth={3} color={themeColors.success} />
            ) : (
              <Circle size={12} color={themeColors.textSecondary} />
            )}
            <Text
              className={`text-xs ${
                item.met
                  ? 'font-medium text-primary dark:text-dark-primary'
                  : 'text-secondary dark:text-dark-secondary'
              }`}
            >
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function RegisterStep2AccountScreen() {
  const fontScale = useFontScaleMultiplier();
  const registerDraft = useOnboardingStore((state) => state.registerDraft);
  const updateRegisterDraft = useOnboardingStore((state) => state.updateRegisterDraft);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterAccountFormValues>({
    resolver: zodResolver(registerAccountSchema),
    defaultValues: {
      first_name: registerDraft.first_name,
      last_name: registerDraft.last_name,
      email: registerDraft.email,
      password: registerDraft.password,
    },
  });

  const passwordValue = useWatch({ control, name: 'password' });

  const onSubmit = (values: RegisterAccountFormValues) => {
    updateRegisterDraft({
      first_name: values.first_name,
      last_name: values.last_name,
      email: values.email,
      password: values.password,
    });
    router.push('/(auth)/register/step-3-basics');
  };

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      header={<OnboardingHeader currentStep={2} totalSteps={3} />}
      footer={
        <View className="gap-2.5">
          <PrivacyNotice />
          <Button
            title="Continuar"
            haptic
            onPress={() => void handleSubmit(onSubmit)()}
          />
        </View>
      }
    >
      <View className="flex-1 pt-2">
        <View className="mb-7 gap-2">
          <Text
            style={{ fontSize: Math.round(28 * fontScale), lineHeight: Math.round(34 * fontScale) }}
            className="font-bold tracking-tight text-primary dark:text-dark-primary"
          >
            Tus datos de acceso
          </Text>
          <Text
            style={{ fontSize: Math.round(15 * fontScale), lineHeight: Math.round(22 * fontScale) }}
            className="text-secondary dark:text-dark-secondary"
          >
            Crea tus credenciales para sincronizar tu perfil y rutinas en cualquier dispositivo.
          </Text>
        </View>

        <View className="gap-4">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="first_name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Nombre"
                    placeholder="Carlos"
                    autoCapitalize="words"
                    textContentType="givenName"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.first_name?.message}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="last_name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Apellido"
                    placeholder="Pérez"
                    autoCapitalize="words"
                    textContentType="familyName"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.last_name?.message}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Correo electrónico"
                placeholder="tu@correo.com"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Contraseña"
                placeholder="Mínimo 6 caracteres"
                isPassword
                autoCapitalize="none"
                textContentType="newPassword"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.password?.message}
              />
            )}
          />

          <PasswordRequirements password={passwordValue} />
        </View>
      </View>
    </ScreenContainer>
  );
}
