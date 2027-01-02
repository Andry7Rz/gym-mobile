import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { MessageSquareText, X } from 'lucide-react-native';
import {
  AdminSupportReportItem,
  formatRelativeDate,
  useAdminReports,
  useUpdateAdminReport,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import {
  SupportReportStatus,
  translateSupportCategory,
  translateSupportStatus,
} from '../../api/support.api';
import { useSettingsStore } from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { RoleCode } from '../../types/auth.types';
import { triggerHaptic } from '../../utils/haptics';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Skeleton } from '../ui/Skeleton';
import { UserAvatar } from '../ui/UserAvatar';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

type ReportFilter = SupportReportStatus | '';

const FILTER_OPTIONS: readonly { value: ReportFilter; label: string }[] = [
  { value: 'OPEN', label: 'Abiertos' },
  { value: 'IN_PROGRESS', label: 'En progreso' },
  { value: 'RESOLVED', label: 'Resueltos' },
  { value: '', label: 'Todos' },
] as const;

const STATUS_CHOICES: readonly { value: SupportReportStatus; label: string }[] = [
  { value: 'OPEN', label: 'Abierto' },
  { value: 'IN_PROGRESS', label: 'En progreso' },
  { value: 'RESOLVED', label: 'Resuelto' },
] as const;

function roleTone(role?: RoleCode | null): 'accent' | 'warning' | 'neutral' {
  if (role === 'ADM') return 'warning';
  if (role === 'TRN') return 'accent';
  return 'neutral';
}

function ReportDetailModal({
  report,
  onClose,
}: {
  report: AdminSupportReportItem | null;
  onClose: () => void;
}) {
  const themeColors = useThemeColors();
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const updateMutation = useUpdateAdminReport();

  const [status, setStatus] = useState<SupportReportStatus>(report?.status ?? 'OPEN');
  const [responseText, setResponseText] = useState<string>(report?.admin_response ?? '');
  const [serverError, setServerError] = useState<string | null>(null);
  const [syncedId, setSyncedId] = useState<number | null>(report?.id ?? null);

  if (report && report.id !== syncedId) {
    setSyncedId(report.id);
    setStatus(report.status);
    setResponseText(report.admin_response ?? '');
    setServerError(null);
  }

  const handleClose = () => {
    if (updateMutation.isPending) return;
    setServerError(null);
    onClose();
  };

  const handleSave = () => {
    if (!report) return;
    setServerError(null);
    const trimmed = responseText.trim();
    updateMutation.mutate(
      {
        id: report.id,
        payload: {
          status,
          ...(trimmed.length > 0 ? { admin_response: trimmed } : {}),
        },
      },
      {
        onSuccess: () => {
          triggerHaptic('success');
          onClose();
        },
        onError: (err) => {
          triggerHaptic('error');
          setServerError(extractApiErrorMessage(err));
        },
      },
    );
  };

  return (
    <Modal
      visible={report !== null}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/55"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable className="flex-1" onPress={handleClose} />
        <View className="max-h-[90%] rounded-t-3xl border-t border-border bg-background pb-6 dark:border-dark-border dark:bg-dark-background">
          <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-4 dark:border-dark-border">
            <View className="flex-1">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                Gestionar reporte #{report?.id ?? ''}
              </Text>
              <Text className="mt-0.5 text-xs text-secondary dark:text-dark-secondary">
                Actualiza el estado y responde al usuario.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              disabled={updateMutation.isPending}
              onPress={handleClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-75 dark:border-dark-border dark:bg-dark-card"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>

          {report ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-4 px-5 pt-4 pb-3"
              showsVerticalScrollIndicator={false}
            >
              {/* Info usuario */}
              <Card className="flex-row items-center gap-3 p-3.5">
                <UserAvatar
                  size={40}
                  avatarId={report.user?.avatar_id}
                  fullName={report.user?.full_name}
                />
                <View className="flex-1 gap-0.5">
                  <View className="flex-row items-center gap-2">
                    <Text
                      numberOfLines={1}
                      className="shrink text-sm font-bold text-primary dark:text-dark-primary"
                    >
                      {report.user?.full_name ?? `Usuario #${report.user_id}`}
                    </Text>
                    {report.user ? (
                      <Badge
                        label={report.user.role_code}
                        tone={roleTone(report.user.role_code)}
                      />
                    ) : null}
                  </View>
                  {report.user?.email ? (
                    <Text
                      numberOfLines={1}
                      className="text-xs text-secondary dark:text-dark-secondary"
                    >
                      {report.user.email}
                    </Text>
                  ) : null}
                </View>
              </Card>

              {/* Detalle del reporte */}
              <Card className="gap-2 p-4">
                <View className="flex-row items-center justify-between gap-2">
                  <Badge
                    label={translateSupportCategory(report.category)}
                    tone="neutral"
                  />
                  <Text
                    style={TAB_NUM}
                    className="text-[11px] text-secondary dark:text-dark-secondary"
                  >
                    {formatRelativeDate(report.created_at)}
                  </Text>
                </View>
                <Text className="text-base font-bold text-primary dark:text-dark-primary">
                  {report.subject}
                </Text>
                <Text className="text-sm leading-5 text-secondary dark:text-dark-secondary">
                  {report.description}
                </Text>
              </Card>

              {serverError ? (
                <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
                  <Text className="text-xs font-medium text-danger">{serverError}</Text>
                </View>
              ) : null}

              {/* Estado */}
              <View className="gap-2">
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Estado del reporte
                </Text>
                <View className="flex-row gap-2">
                  {STATUS_CHOICES.map((opt) => {
                    const selected = status === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          triggerHaptic('selection');
                          setStatus(opt.value);
                        }}
                        className={`min-h-[42px] flex-1 items-center justify-center rounded-xl border px-2 ${
                          selected
                            ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                            : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                        }`}
                      >
                        <Text
                          className={`text-xs font-bold ${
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
              </View>

              {/* Respuesta admin */}
              <Input
                label="Respuesta del administrador"
                placeholder="Escribe una respuesta clara para el usuario..."
                multiline
                value={responseText}
                onChangeText={setResponseText}
              />

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Button
                    title="Cancelar"
                    variant="secondary"
                    disabled={updateMutation.isPending}
                    onPress={handleClose}
                  />
                </View>
                <View className="flex-1">
                  <Button
                    title="Guardar"
                    loading={updateMutation.isPending}
                    onPress={handleSave}
                  />
                </View>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function AdminReportsTab() {
  const themeColors = useThemeColors();
  const [filter, setFilter] = useState<ReportFilter>('OPEN');
  const [selectedReport, setSelectedReport] = useState<AdminSupportReportItem | null>(null);

  const reportsQuery = useAdminReports(filter);
  const reports = reportsQuery.data?.reports ?? [];

  return (
    <View className="gap-4">
      {/* Filtros horizontales */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
      >
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.value;
          return (
            <Pressable
              key={opt.value || 'ALL'}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                triggerHaptic('selection');
                setFilter(opt.value);
              }}
              className={`min-h-[40px] items-center justify-center rounded-xl border px-3.5 ${
                active
                  ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                  : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  active ? 'text-white' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {reportsQuery.isLoading && !reportsQuery.data ? (
        <View className="gap-3">
          <Skeleton height={132} className="rounded-2xl" />
          <Skeleton height={132} className="rounded-2xl" />
        </View>
      ) : reportsQuery.isError ? (
        <Card className="gap-3 border-danger/40">
          <Text className="text-sm text-danger">
            {extractApiErrorMessage(reportsQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            onPress={() => void reportsQuery.refetch()}
          />
        </Card>
      ) : reports.length === 0 ? (
        <Card className="items-center gap-2 py-10">
          <MessageSquareText size={28} color={themeColors.textSecondary} />
          <Text className="text-base font-bold text-primary dark:text-dark-primary">
            No hay reportes en esta vista
          </Text>
          <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
            Los reportes enviados por clientes y entrenadores aparecerán aquí.
          </Text>
        </Card>
      ) : (
        <View className="gap-3">
          {reports.map((report) => {
            const statusInfo = translateSupportStatus(report.status);
            return (
              <Pressable
                key={report.id}
                accessibilityRole="button"
                onPress={() => {
                  triggerHaptic('selection');
                  setSelectedReport(report);
                }}
                className="gap-3 rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
              >
                <View className="flex-row items-center gap-3">
                  <UserAvatar
                    size={38}
                    avatarId={report.user?.avatar_id}
                    fullName={report.user?.full_name}
                  />
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row flex-wrap items-center gap-1.5">
                      <Text
                        numberOfLines={1}
                        className="shrink text-sm font-bold text-primary dark:text-dark-primary"
                      >
                        {report.user?.full_name ?? `Usuario #${report.user_id}`}
                      </Text>
                      {report.user ? (
                        <Badge
                          label={report.user.role_code}
                          tone={roleTone(report.user.role_code)}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={TAB_NUM}
                      className="text-[11px] text-secondary dark:text-dark-secondary"
                    >
                      {formatRelativeDate(report.created_at)}
                    </Text>
                  </View>
                  <Badge label={statusInfo.label} tone={statusInfo.tone} />
                </View>

                <View className="gap-1">
                  <View className="flex-row items-center gap-2">
                    <Badge
                      label={translateSupportCategory(report.category)}
                      tone="neutral"
                    />
                  </View>
                  <Text className="mt-1 text-sm font-bold text-primary dark:text-dark-primary">
                    {report.subject}
                  </Text>
                  <Text
                    numberOfLines={3}
                    className="text-xs leading-5 text-secondary dark:text-dark-secondary"
                  >
                    {report.description}
                  </Text>
                </View>

                {report.admin_response ? (
                  <View className="rounded-xl border border-accent/25 bg-accent/10 px-3 py-2 dark:border-dark-accent/25 dark:bg-dark-accent/15">
                    <Text
                      numberOfLines={2}
                      className="text-xs text-primary dark:text-dark-primary"
                    >
                      <Text className="font-bold text-accent dark:text-dark-accent">
                        Respuesta:{' '}
                      </Text>
                      {report.admin_response}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}

      <ReportDetailModal
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
      />
    </View>
  );
}
