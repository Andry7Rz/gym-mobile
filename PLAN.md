# PLAN.md — Roadmap `gym-mobile`

## Fase 1 — Setup, Design System y prueba en Expo Go
- [x] Proyecto Expo + TypeScript + Expo Router
- [x] NativeWind, TanStack Query, Zustand, RHF + Zod, Axios
- [x] Tema, componentes UI base (ScreenContainer, Button, Input, Card, Badge)
- [ ] Verificación en Android e iOS con Expo Go

## Fase 2 — Cliente HTTP, Auth y pantallas `(auth)`
- [ ] Cliente Axios con interceptores JWT, 401 (logout) y 429 (rate limit)
- [ ] Auth store (Zustand + `expo-secure-store`), redirección por rol
- [ ] Login
- [ ] Register
- [ ] Recover Password
- [ ] Completar Perfil

## Fase 3 — Flujo Cliente `(client)`
- [ ] Rutina activa / código `COACH-XXXX`
- [ ] Modo Entrenamiento (`POST /api/sessions`)
- [ ] Progreso (`analytics` e `history`)
- [ ] Chat IA (`POST /api/ai/consult`, `GET /api/ai/history`)
- [ ] Perfil y mensualidad

## Fase 4 — Flujo Entrenador `(trainer)`
- [ ] Clientes e `invite_code`
- [ ] Solicitudes `PENDING`
- [ ] Mensualidades
- [ ] Catálogo de ejercicios
- [ ] Creador de rutinas
- [ ] Asignaciones

## Fase 5 — Pulido y release
- [ ] Skeletons
- [ ] Empty states
- [ ] Haptics
- [ ] Ícono y splash
- [ ] Compilación `.apk` con EAS Build (`eas.json`)
