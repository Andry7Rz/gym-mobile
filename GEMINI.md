# GEMINI.md — Reglas del proyecto `gym-mobile`

App móvil (Expo + React Native, Android/iOS) que consume `gym-backend` (Node.js/Express/Prisma).

## Stack obligatorio
- **TypeScript estricto**: prohibido `any` (usar `unknown` + narrowing o tipos/Zod).
- **Expo Router** para toda la navegación (rutas en `app/`).
- **NativeWind** para estilos (`className`); colores desde `tailwind.config.js` / `src/theme/colors.ts`.
- **Axios + TanStack Query** para datos. Mutaciones y queries mediante hooks de `useQuery`/`useMutation`.
- **Zustand + `expo-secure-store`** para estado de sesión. **NUNCA `AsyncStorage` para el JWT.**
- **Zod + `react-hook-form`** (con `@hookform/resolvers`) para todos los formularios. Schemas en `src/schemas/`.
- Instalar dependencias siempre con `npx expo install`.

## Estilo visual: Dark Mode deportivo, minimalista y sobrio
| Rol | Color |
|---|---|
| Fondo | `#0A0C10` |
| Tarjetas | `#131720` |
| Bordes | `#222836` |
| Texto principal / secundario | `#F8FAFC` / `#94A3B8` |
| Acento único | `#22C55E` |
| Estados | éxito `#22C55E`, advertencia `#F59E0B`, error `#EF4444` |

Reglas:
- Sin gradientes chillones ni sombras pesadas.
- Radios moderados: `8px`–`12px`.
- Botones y campos táctiles con altura mínima de `48px`.
- `SafeAreaView` (de `react-native-safe-area-context`) obligatorio en cada pantalla (vía `ScreenContainer`).
- `tabular-nums` (`fontVariant: ['tabular-nums']`) en métricas, pesos y contadores.
- Reutilizar componentes de `src/components/ui/`; no estilos ad hoc duplicados.

## Separación de capas
- **Toda llamada HTTP vive en `src/api/`.** Jamás dentro de pantallas ni componentes.
- Las pantallas solo consumen hooks/funciones de `src/api/` (con TanStack Query).
- `src/api/client.ts` es la única instancia de Axios (token Bearer, manejo de 401 y 429).
- Estructura: `app/` (rutas) · `src/api` · `src/components/ui` · `src/store` · `src/schemas` · `src/types` · `src/theme`.

## Entorno
- URL del backend: `EXPO_PUBLIC_API_URL` (ver `.env.example`). `.env` nunca se versiona.
- Antes de dar una tarea por terminada: `npx tsc --noEmit` sin errores.
