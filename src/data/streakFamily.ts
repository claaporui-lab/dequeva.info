export type StreakFamilyMember = {
  id: string;
  nombre: string;
  díasNecesarios: number;
  imagen: string | null;
};

export const streakFamily: StreakFamilyMember[] = [
  {
    id: 'dequevita',
    nombre: 'Dequevita',
    díasNecesarios: 1,
    imagen: null,
  },
];
