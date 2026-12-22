import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AiPreferences } from '../types/home.types';

export interface LinkedTrainer {
  name: string;
  specialty?: string;
}

interface CoachState {
  aiCoachEnabled: boolean;
  aiPreferences: AiPreferences | null;
  pendingTrainerCode: string | null;
  linkedTrainer: LinkedTrainer | null;
  setAiCoach: (enabled: boolean, prefs?: AiPreferences | null) => void;
  setPendingTrainerCode: (code: string | null) => void;
  setLinkedTrainer: (trainer: LinkedTrainer | null) => void;
  resetCoach: () => void;
}

export const useCoachStore = create<CoachState>()(
  persist(
    (set) => ({
      aiCoachEnabled: false,
      aiPreferences: null,
      pendingTrainerCode: null,
      linkedTrainer: null,
      setAiCoach: (enabled, prefs) =>
        set((s) => ({ aiCoachEnabled: enabled, aiPreferences: prefs ?? s.aiPreferences })),
      setPendingTrainerCode: (code) => set({ pendingTrainerCode: code }),
      setLinkedTrainer: (trainer) => set({ linkedTrainer: trainer, pendingTrainerCode: null }),
      resetCoach: () =>
        set({
          aiCoachEnabled: false,
          aiPreferences: null,
          pendingTrainerCode: null,
          linkedTrainer: null,
        }),
    }),
    { name: 'coach-store', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
