# GEMINI.md — Reglas del proyecto `gym-mobile`

App móvil (Expo + React Native, Android/iOS) que consume `gym-backend` (Node.js/Express/Prisma).

## Stack obligatorio
- **TypeScript estricto**: prohibido `any` (usar `unknown` + narrowing o tipos/Zod).
- **Expo Router** para toda la navegación (rutas en `app/`).
- **NativeWind** para estilos (`className`) con soporte de doble tema (`dark:`); colores desde `tailwind.config.js` / `src/theme/colors.ts`.
- **Axios + TanStack Query** para datos. Mutaciones y queries mediante hooks de `useQuery`/`useMutation`.
- **Zustand + `expo-secure-store`** para estado de sesión (`src/store/auth.store.ts`) y tema (`src/store/theme.store.ts`). **NUNCA `AsyncStorage` para el JWT.**
- **Zod + `react-hook-form`** (con `@hookform/resolvers`) para todos los formularios. Schemas en `src/schemas/`.
- Instalar dependencias siempre con `npx expo install`.

## Estilo visual: Doble Tema sobrio, limpio y profesional (Claro principal + Oscuro)
Tema por defecto: **Claro (`light`)**, alternable en tiempo real a **Oscuro (`dark`)** mediante NativeWind (`useColorScheme` / clases `dark:`) sincronizado con `src/store/theme.store.ts`.

| Rol | Tema Claro (Principal) | Tema Oscuro |
|---|---|---|
| Fondo | `#F8FAFC` | `#0A0C10` |
| Tarjetas | `#FFFFFF` | `#131720` |
| Bordes | `#E2E8F0` | `#222836` |
| Texto principal / secundario | `#0F172A` / `#64748B` | `#F8FAFC` / `#94A3B8` |
| Acento | `#2563EB` | `#22C55E` |
| Estados | éxito `#22C55E`, advertencia `#F59E0B`, error `#EF4444` | éxito `#22C55E`, advertencia `#F59E0B`, error `#EF4444` |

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
