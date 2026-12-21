---
name: mobile-ui-system
description: Sistema de diseño dual (Claro principal + Oscuro) para gym-mobile inspirado en Hevy, Strava y Linear.
---

# Mobile UI System — `gym-mobile`

Estética sobria, atlética y de alta precisión. Prioriza legibilidad, espaciado generoso y retroalimentación táctil clara tanto en **Tema Claro (principal)** como en **Tema Oscuro**.

## Paleta dual obligatoria

Usa siempre tokens de `tailwind.config.js` (con prefijo `dark:`) y `useThemeColors()` de `src/store/theme.store.ts` para props nativas (íconos, spinners, placeholders).

| Rol | Tema Claro (Principal) | Tema Oscuro | Clase NativeWind |
|---|---|---|---|
| Fondo | `#F8FAFC` | `#0A0C10` | `bg-background dark:bg-dark-background` |
| Superficie / Tarjeta | `#FFFFFF` | `#131720` | `bg-card dark:bg-dark-card` |
| Borde | `#E2E8F0` | `#222836` | `border-border dark:border-dark-border` |
| Texto principal | `#0F172A` | `#F8FAFC` | `text-primary dark:text-dark-primary` |
| Texto secundario | `#64748B` | `#94A3B8` | `text-secondary dark:text-dark-secondary` |
| Acento | `#2563EB` | `#22C55E` | `bg-accent dark:bg-dark-accent` / `text-accent dark:text-dark-accent` |
| Éxito / Alerta / Error | `#22C55E` / `#F59E0B` / `#EF4444` | `#22C55E` / `#F59E0B` / `#EF4444` | `text-success` / `text-warning` / `text-danger` |

## Reglas estrictas de interfaz

1. **Cero gradientes chillones y cero sombras pesadas**: la jerarquía visual se construye con contraste de superficies (`background` vs. `card`), bordes sutiles de `1px` y acentos medidos (`accent/10`, `dark:bg-dark-accent/15`).
2. **Tipografía con jerarquía clara**:
   - Display / Héroe: `text-4xl font-extrabold tracking-tight` (`36px`).
   - Título de pantalla: `text-[28px] font-bold tracking-tight` o `text-3xl font-bold tracking-tight`.
   - Subtítulo descriptivo: `text-base leading-6 text-secondary dark:text-dark-secondary`.
   - Etiquetas y metadatos: `text-xs font-semibold uppercase tracking-wider` o `text-sm font-medium`.
3. **Números tabulares (`tabular-nums`)**: obligatorio `style={{ fontVariant: ['tabular-nums'] }}` en métricas, pesos, fechas, estaturas, porcentajes y contadores de pasos (`Paso 1 de 3`).
4. **Áreas táctiles generosas**:
   - Botones principales e inputs: altura mínima de **`52px`** (`min-h-[52px]`).
   - Botones de ícono (volver, tema, ojo de contraseña): mínimo `48px × 48px`.
5. **Radios moderados (`10px–16px`)**: usa `rounded-xl` (`12px`) en inputs y botones, y `rounded-2xl` (`16px`) en tarjetas destacadas y contenedores de selección.
6. **`SafeAreaView` obligatorio**: todas las pantallas deben envolver su contenido en `ScreenContainer` (que utiliza `SafeAreaView` de `react-native-safe-area-context`).
7. **Espaciado amplio**: padding horizontal consistente (`px-5` / `px-6`), separación vertical cómoda entre bloques (`gap-4`, `gap-5`, `gap-6`) y aire en los bordes superior e inferior.
8. **Reutilización obligatoria**: usar primitivos de `src/components/ui/` (`ScreenContainer`, `Button`, `Input`, `Card`, `Badge`, `SelectCard`, `OnboardingHeader`, `ThemeToggleButton`) en lugar de duplicar estilos ad hoc.
