import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

type Icono = ComponentProps<typeof MaterialCommunityIcons>['name'];

export const ICONO_DEPORTE: Record<string, Icono> = {
  futbol_5: 'soccer',
  futbol_7: 'soccer',
  futbol_11: 'soccer-field',
  voleibol: 'volleyball',
  padel: 'tennis',
};
