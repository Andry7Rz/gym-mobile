---
name: onboarding-flow
description: Patrón obligatorio para flujos guiados multi-paso (registro y onboarding de perfil) en gym-mobile.
---

# Onboarding Flow — `gym-mobile`

Todo flujo de registro o configuración inicial debe sentirse fluido, enfocado y sin fricción, siguiendo el estándar de apps modernas de fitness.

## Principios obligatorios

1. **Una idea por pantalla**:
   - Nunca agrupar formularios largos en una sola vista.
   - Cada pantalla responde a una sola decisión o grupo mínimo de datos (ej. Rol -> Credenciales -> Datos básicos -> Objetivo -> Nivel -> Medidas).
2. **Cabecera estándar (`OnboardingHeader`)**:
   - Botón `Atrás` táctil (`48px × 48px`) a la izquierda (o acción secundaria/salir si es el primer paso bloqueado por sesión).
   - Barra de progreso superior animada con `react-native-reanimated` (`withTiming`) proporcional a `currentStep / totalSteps`.
   - Indicador textual `Paso X de Y` con `fontVariant: ['tabular-nums']`.
3. **CTA principal fijo en la parte inferior**:
   - El contenido principal vive en un `ScrollView` flexible (`flex-1`, `keyboardShouldPersistTaps="handled"`).
   - El botón principal (`Continuar`, `Crear cuenta`, `Finalizar`) permanece anclado en un footer fijo respetando `KeyboardAvoidingView` y el área segura inferior.
   - Mantener el botón deshabilitado o mostrar validación clara antes de avanzar al siguiente paso.
4. **Tarjetas grandes seleccionables (`SelectCard`)**:
   - **Prohibido** usar switches simples, dropdowns nativos o chips diminutos para elegir rol, género, objetivo, nivel o especialidad.
   - Usar `SelectCard` con ícono de `lucide-react-native`, título claro, descripción breve (1–2 líneas), borde de acento (`border-accent dark:border-dark-accent`) e indicador check cuando está activa.
5. **Feedback háptico (`expo-haptics`)**:
   - Disparar `Haptics.selectionAsync()` al seleccionar una `SelectCard`.
   - Disparar `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)` en acciones primarias clave o `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)` al completar el flujo.
   - Envolver llamadas a haptics con `.catch(() => undefined)` para seguridad en dispositivos sin motor háptico o web.
6. **Estado temporal entre pasos**:
   - Compartir datos entre pantallas mediante un store dedicado (`src/store/onboarding.store.ts` con Zustand).
   - Validar cada paso con un schema de Zod (`react-hook-form` + `zodResolver`) antes de avanzar.
   - Limpiar el store temporal (`reset()`) al completar el registro/perfil o al cerrar sesión.
