import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ChevronDown, ChevronUp, MessageSquareText, X } from 'lucide-react-native';
import { formatRelativeDate } from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import {
  SUPPORT_CATEGORY_OPTIONS,
  translateSupportCategory,
  translateSupportStatus,
  useCreateSupportReport,
  useMySupportReports,
} from '../../api/support.api';
import {
  CreateSupportReportFormValues,
  createSupportReportSchema,
} from '../../schemas/settings.schemas';
import { useSettingsStore } from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

function ModalFrame({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const themeColors = useThemeColors();
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/55"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable className="flex-1" onPress={onClose} />
        <View className="max-h-[90%] rounded-t-3xl border-t border-border bg-background pb-6 dark:border-dark-border dark:bg-dark-background">
          <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-4 dark:border-dark-border">
            <View className="flex-1">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                {title}
              </Text>
              {subtitle ? (
                <Text className="mt-0.5 text-xs text-secondary dark:text-dark-secondary">
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-75 dark:border-dark-border dark:bg-dark-card"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-4 px-5 pt-4 pb-4"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SupportReportsModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const themeColors = useThemeColors();
  const [tab, setTab] = useState<'new' | 'mine'>('new');
  const [serverError, setServerError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const createMutation = useCreateSupportReport();
  const myReportsQuery = useMySupportReports(visible);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateSupportReportFormValues>({
    resolver: zodResolver(createSupportReportSchema),
    defaultValues: {
      category: 'BUG',
      subject: '',
      description: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    setSuccessNotice(null);
    createMutation.mutate(values, {
      onSuccess: (res) => {
        triggerHaptic('success');
        reset({ category: 'BUG', subject: '', description: '' });
        setSuccessNotice(
          res.message ?? 'Reporte enviado. Nuestro equipo lo revisará pronto.',
        );
        setTab('mine');
      },
      onError: (err) => {
        triggerHaptic('error');
        setServerError(extractApiErrorMessage(err));
      },
    });
  });

  const reports = myReportsQuery.data?.reports ?? [];

  return (
    <ModalFrame
      visible={visible}
      title="Ayuda y reportes"
      subtitle="Envía incidencias o consulta las respuestas del equipo."
      onClose={onClose}
    >
      {/* Selector segmentado */}
      <View className="flex-row rounded-2xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'new' }}
          onPress={() => {
            triggerHaptic('selection');
            setTab('new');
          }}
          className={`min-h-[42px] flex-1 items-center justify-center rounded-xl px-2 ${
            tab === 'new' ? 'bg-accent dark:bg-dark-accent' : ''
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              tab === 'new'
                ? 'text-white'
                : 'text-secondary dark:text-dark-secondary'
            }`}
          >
            Nuevo reporte
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'mine' }}
          onPress={() => {
            triggerHaptic('selection');
            setTab('mine');
          }}
          className={`min-h-[42px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-2 ${
            tab === 'mine' ? 'bg-accent dark:bg-dark-accent' : ''
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              tab === 'mine'
                ? 'text-white'
                : 'text-secondary dark:text-dark-secondary'
            }`}
          >
            Mis reportes
          </Text>
          {reports.length > 0 ? (
            <View
              className={`rounded-full px-1.5 py-0.5 ${
                tab === 'mine' ? 'bg-white/25' : 'bg-accent/15 dark:bg-dark-accent/20'
              }`}
            >
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className={`text-[11px] font-bold ${
                  tab === 'mine' ? 'text-white' : 'text-accent dark:text-dark-accent'
                }`}
              >
                {reports.length}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {tab === 'new' ? (
        <View className="gap-4">
          {serverError ? (
            <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
              <Text className="text-xs font-medium text-danger">{serverError}</Text>
            </View>
          ) : null}

          <View className="gap-2">
            <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
              Categoría
            </Text>
            <Controller
              control={control}
              name="category"
              render={({ field: { onChange, value } }) => (
                <View className="flex-row flex-wrap gap-2">
                  {SUPPORT_CATEGORY_OPTIONS.map((opt) => {
                    const selected = value === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        accessibilityRole="button"
                        onPress={() => {
                          triggerHaptic('selection');
                          onChange(opt.value);
                        }}
                        className={`min-h-[38px] items-center justify-center rounded-xl border px-3 py-1.5 ${
                          selected
                            ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                            : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                        }`}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            selected
                              ? 'text-white'
                              : 'text-primary dark:text-dark-primary'
                          }`}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />
          </View>

          <Controller
            control={control}
            name="subject"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Asunto"
                placeholder="Resumen breve del problema o sugerencia"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.subject?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Descripción"
                placeholder="Cuéntanos qué ocurrió y cómo podemos ayudarte..."
                multiline
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.description?.message}
              />
            )}
          />

          <Button
            title="Enviar reporte"
            loading={createMutation.isPending}
            onPress={() => void onSubmit()}
          />
        </View>
      ) : (
        <View className="gap-3">
          {successNotice ? (
            <View className="flex-row items-center gap-2 rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5">
              <CheckCircle2 size={16} color={themeColors.success} />
              <Text className="flex-1 text-xs font-semibold text-success">
                {successNotice}
              </Text>
            </View>
          ) : null}

          {myReportsQuery.isLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator color={themeColors.accent} />
            </View>
          ) : myReportsQuery.isError ? (
            <Card className="gap-3 border-danger/40">
              <Text className="text-xs text-danger">
                {extractApiErrorMessage(myReportsQuery.error)}
              </Text>
              <Button
                title="Reintentar"
                variant="secondary"
                onPress={() => void myReportsQuery.refetch()}
              />
            </Card>
          ) : reports.length === 0 ? (
            <Card className="items-center gap-2 py-8">
              <MessageSquareText size={26} color={themeColors.textSecondary} />
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Aún no has enviado reportes
              </Text>
              <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
                Si detectas algún error o tienes una sugerencia, crea un reporte en la
                pestaña anterior.
              </Text>
            </Card>
          ) : (
            reports.map((report) => {
              const statusInfo = translateSupportStatus(report.status);
              return (
                <Card key={report.id} className="gap-2.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Badge
                      label={translateSupportCategory(report.category)}
                      tone="neutral"
                    />
                    <Badge label={statusInfo.label} tone={statusInfo.tone} />
                  </View>

                  <View className="gap-1">
                    <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                      {report.subject}
                    </Text>
                    <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
                      {report.description}
                    </Text>
                  </View>

                  {report.admin_response ? (
                    <View className="gap-1 rounded-xl border border-accent/30 bg-accent/10 p-3 dark:border-dark-accent/30 dark:bg-dark-accent/15">
                      <Text className="text-[11px] font-bold uppercase tracking-wider text-accent dark:text-dark-accent">
                        Respuesta del equipo
                      </Text>
                      <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
                        {report.admin_response}
                      </Text>
                    </View>
                  ) : null}

                  <Text
                    style={{ fontVariant: ['tabular-nums'] }}
                    className="text-[11px] text-secondary dark:text-dark-secondary"
                  >
                    Enviado {formatRelativeDate(report.created_at)}
                  </Text>
                </Card>
              );
            })
          )}
        </View>
      )}
    </ModalFrame>
  );
}

const FAQ_ITEMS: readonly { q: string; a: string }[] = [
  {
    q: '¿Cuánto tiempo dura mi sesión abierta?',
    a: 'Tu sesión en GymLab permanece activa hasta por 7 días de forma segura usando almacenamiento cifrado (Expo SecureStore). Si cambias tu contraseña o cierras sesión manualmente, deberás ingresar de nuevo.',
  },
  {
    q: '¿Cómo me vinculo con un entrenador?',
    a: 'Desde la pestaña Coach puedes explorar entrenadores disponibles y enviar una solicitud, o ingresar directamente el código de invitación único que te comparta tu coach.',
  },
  {
    q: '¿Cómo funciona el caché local y los videos offline?',
    a: 'Al consultar ejercicios, rutinas o tu perfil, GymLab guarda una copia local para abrir la app al instante. Los videos .mp4 de técnica se almacenan en el caché del dispositivo la primera vez que los reproduces para no volver a consumir tus datos.',
  },
  {
    q: '¿Qué ocurre si limpio la caché del dispositivo?',
    a: 'Se eliminan únicamente los videos descargados y los datos temporales para liberar espacio. Tu sesión, tus rutinas en la nube y tus preferencias de tema y accesibilidad permanecen intactos.',
  },
  {
    q: '¿Cómo personalizo los colores o el tamaño del texto?',
    a: 'En Configuración > Apariencia puedes combinar 5 paletas de color con Modo Claro u Oscuro (10 combinaciones en total). En Accesibilidad puedes activar Texto grande, Alto contraste y Reducir animaciones.',
  },
  {
    q: '¿Puedo cambiar mi unidad de peso o descanso por defecto?',
    a: 'Sí. En Configuración > Entrenamiento puedes elegir entre kilogramos (kg) o libras (lb), definir tu tiempo de descanso por defecto (60s, 90s o 120s) y activar la opción de mantener la pantalla encendida.',
  },
] as const;

export function FaqModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const themeColors = useThemeColors();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <ModalFrame
      visible={visible}
      title="Preguntas frecuentes"
      subtitle="Respuestas rápidas sobre el uso de GymLab."
      onClose={onClose}
    >
      <Card className="overflow-hidden p-0">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Pressable
              key={item.q}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => {
                triggerHaptic('selection');
                setOpenIndex(isOpen ? null : idx);
              }}
              className={`px-4 py-3.5 active:opacity-80 ${
                idx > 0 ? 'border-t border-border dark:border-dark-border' : ''
              }`}
            >
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-sm font-bold text-primary dark:text-dark-primary">
                  {item.q}
                </Text>
                {isOpen ? (
                  <ChevronUp size={18} color={themeColors.textSecondary} />
                ) : (
                  <ChevronDown size={18} color={themeColors.textSecondary} />
                )}
              </View>
              {isOpen ? (
                <Text className="mt-2 text-xs leading-5 text-secondary dark:text-dark-secondary">
                  {item.a}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </Card>
    </ModalFrame>
  );
}

export function LegalModal({
  kind,
  onClose,
}: {
  kind: 'terms' | 'privacy' | null;
  onClose: () => void;
}) {
  const isTerms = kind === 'terms';

  return (
    <ModalFrame
      visible={kind !== null}
      title={isTerms ? 'Términos y Condiciones' : 'Política de Privacidad'}
      subtitle="GymLab · Última actualización: 2027"
      onClose={onClose}
    >
      {isTerms ? (
        <View className="gap-3.5">
          <Card className="gap-2">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              1. Uso de la plataforma
            </Text>
            <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
              GymLab ofrece herramientas digitales para planificación de rutinas, registro de
              entrenamientos, comunicación con entrenadores y asistencia mediante inteligencia
              artificial. El usuario se compromete a proporcionar información veraz y usar la
              aplicación de forma responsable.
            </Text>
          </Card>
          <Card className="gap-2">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              2. Salud y responsabilidad física
            </Text>
            <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
              Las rutinas, videos de técnica y recomendaciones del Coach IA tienen carácter
              informativo y no sustituyen el criterio de un médico o profesional de la salud.
              Consulta con un especialista antes de iniciar programas de alta intensidad.
            </Text>
          </Card>
          <Card className="gap-2">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              3. Cuentas y conducta
            </Text>
            <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
              Cada cuenta es personal e intransferible. GymLab podrá suspender cuentas que
              incurran en uso indebido, abuso de mensajería o manipulación no autorizada del
              servicio.
            </Text>
          </Card>
        </View>
      ) : (
        <View className="gap-3.5">
          <Card className="gap-2">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              1. Datos que recopilamos
            </Text>
            <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
              Recopilamos los datos necesarios para tu experiencia en GymLab: nombre, correo
              electrónico, rol, perfil físico opcional (peso, estatura, objetivo), rutinas,
              sesiones registradas y reportes de soporte enviados voluntariamente.
            </Text>
          </Card>
          <Card className="gap-2">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              2. Seguridad y almacenamiento local
            </Text>
            <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
              Tus credenciales de sesión (token JWT) se almacenan exclusivamente en el llavero
              seguro del dispositivo (Expo SecureStore). Los videos de ejercicios y copias
              temporales de datos se guardan localmente en el caché del dispositivo y puedes
              eliminarlos en cualquier momento desde Configuración.
            </Text>
          </Card>
          <Card className="gap-2">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              3. Control y eliminación de cuenta
            </Text>
            <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
              Puedes actualizar tus datos desde Editar perfil o solicitar la eliminación de tu
              cuenta directamente desde Configuración &gt; Cuenta &gt; Eliminar cuenta.
            </Text>
          </Card>
        </View>
      )}
    </ModalFrame>
  );
}
