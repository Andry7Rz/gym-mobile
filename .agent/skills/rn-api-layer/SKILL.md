---
name: rn-api-layer
description: Arquitectura estricta de capa de datos (Axios + TanStack Query) y manejo de errores HTTP en gym-mobile.
---

# React Native API Layer — `gym-mobile`

Separación estricta entre UI y red. Las pantallas nunca conocen Axios ni detalles de transporte HTTP.

## Reglas obligatorias

1. **Cero llamadas HTTP en pantallas o componentes**:
   - Prohibido importar `axios` o `apiClient` dentro de `app/` o `src/components/`.
   - Todas las funciones de red viven en `src/api/*.api.ts` (ej. `auth.api.ts`, `profile.api.ts`) y utilizan únicamente la instancia `apiClient` exportada por `src/api/client.ts`.
2. **Consumo mediante TanStack Query**:
   - Lecturas: `useQuery` con `queryKey` descriptivo y tipado (ej. `['profile', 'me']`).
   - Escrituras / Auth: `useMutation`, actualizando caché (`queryClient.setQueryData` / `invalidateQueries`) y el store de sesión (`useAuthStore`) cuando corresponda.
   - Prohibido `any`: tipar payloads, respuestas y errores (`unknown` + narrowing).
3. **Estados de carga claros**:
   - Usar `mutation.isPending` / `query.isLoading` para mostrar spinners en botones (`loading={mutation.isPending}`) y deshabilitar acciones duplicadas.
   - Nunca dejar botones interactivos durante una petición en vuelo.
4. **Manejo limpio de errores HTTP**:
   - Transformar siempre `error: unknown` con `extractApiErrorMessage(error)` de `src/api/client.ts` antes de mostrarlo en UI (banner de error sobrio con `border-danger/40 bg-danger/10`).
   - **`400` (Validación / Zod backend)**: extraer y formatear `detalles`, `error` o `message` en lenguaje legible para el usuario.
   - **`401` (No autorizado / Token expirado)**: el interceptor de `apiClient` elimina el JWT de `expo-secure-store` y dispara `logout()` en `useAuthStore`; el `NavigationGuard` redirige automáticamente al flujo de bienvenida.
   - **`429` (Rate limit)**: respetar `retryAfterSeconds` o header `retry-after` para informar claramente cuánto tiempo esperar.
   - **Sin respuesta de red**: mostrar mensaje claro de conectividad sin exponer stack traces crudos.
5. **Seguridad de sesión**:
   - El JWT se persiste exclusivamente en `expo-secure-store` mediante `src/store/auth.store.ts`. Nunca usar `AsyncStorage`.
