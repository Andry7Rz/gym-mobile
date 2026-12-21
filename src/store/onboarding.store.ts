import { create } from 'zustand';
import {
  ExperienceLevel,
  Gender,
  PrimaryGoal,
  TrainerSpecialty,
} from '../types/auth.types';

export type RegisterRole = 'CLI' | 'TRN';

export interface RegisterDraft {
  role_code: RegisterRole | null;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  birth_date: string;
  gender?: Gender;
}

export interface ClientProfileDraft {
  primary_goal: PrimaryGoal | null;
  experience_level: ExperienceLevel | null;
  height: string;
  initial_body_fat_percentage: string;
  medical_condition: string;
}

export interface TrainerProfileDraft {
  specialty: TrainerSpecialty | null;
  years_experience: string;
  phone: string;
  biography: string;
}

interface OnboardingState {
  registerDraft: RegisterDraft;
  clientProfileDraft: ClientProfileDraft;
  trainerProfileDraft: TrainerProfileDraft;
  updateRegisterDraft: (patch: Partial<RegisterDraft>) => void;
  updateClientProfileDraft: (patch: Partial<ClientProfileDraft>) => void;
  updateTrainerProfileDraft: (patch: Partial<TrainerProfileDraft>) => void;
  resetRegisterDraft: () => void;
  resetClientProfileDraft: () => void;
  resetTrainerProfileDraft: () => void;
  resetAll: () => void;
}

const initialRegisterDraft: RegisterDraft = {
  role_code: null,
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  birth_date: '',
  gender: undefined,
};

const initialClientProfileDraft: ClientProfileDraft = {
  primary_goal: null,
  experience_level: null,
  height: '',
  initial_body_fat_percentage: '',
  medical_condition: '',
};

const initialTrainerProfileDraft: TrainerProfileDraft = {
  specialty: null,
  years_experience: '',
  phone: '',
  biography: '',
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  registerDraft: { ...initialRegisterDraft },
  clientProfileDraft: { ...initialClientProfileDraft },
  trainerProfileDraft: { ...initialTrainerProfileDraft },

  updateRegisterDraft: (patch) =>
    set((state) => ({
      registerDraft: { ...state.registerDraft, ...patch },
    })),

  updateClientProfileDraft: (patch) =>
    set((state) => ({
      clientProfileDraft: { ...state.clientProfileDraft, ...patch },
    })),

  updateTrainerProfileDraft: (patch) =>
    set((state) => ({
      trainerProfileDraft: { ...state.trainerProfileDraft, ...patch },
    })),

  resetRegisterDraft: () => set({ registerDraft: { ...initialRegisterDraft } }),
  resetClientProfileDraft: () => set({ clientProfileDraft: { ...initialClientProfileDraft } }),
  resetTrainerProfileDraft: () => set({ trainerProfileDraft: { ...initialTrainerProfileDraft } }),
  resetAll: () =>
    set({
      registerDraft: { ...initialRegisterDraft },
      clientProfileDraft: { ...initialClientProfileDraft },
      trainerProfileDraft: { ...initialTrainerProfileDraft },
    }),
}));
