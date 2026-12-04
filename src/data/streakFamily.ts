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
    imagen: '/images/mascot/Mascota_kawaii_con_llama_y_destellos.webp',
  },
];
