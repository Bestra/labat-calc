import { Formation, Terrain } from './combat';

export type InfantryFormation = Extract<Formation, 
  | 'Column' 
  | 'Line' 
  | 'Carre' 
  | 'General' 
  | 'Skirmish' 
  | 'Disorder'
  | 'Rout'
  | 'Road_Column'
>;

export type CavalryFormation = Extract<Formation,
  | 'Column'
  | 'Line'
  | 'General'
  | 'Skirmish'
  | 'Rout'
  | 'Road_Column'
>;

export type ArtilleryFormation = Extract<Formation,
  | 'Limbered'
  | 'Unlimbered'
  | 'w_infantry'
>;

export type FireDefenseValue = number | string | null;
