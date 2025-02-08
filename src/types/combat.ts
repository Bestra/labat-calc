export type UnitType = 'Infantry' | 'Cavalry' | 'Artillery';

export type Nationality = 'French' | 'Prussian';

export type Formation = 
  // Infantry & Cavalry formations
  | 'Column' 
  | 'Line'
  | 'General'
  | 'Skirmish'
  | 'Rout'
  | 'Road_Column'
  // Infantry-only formations
  | 'Carre'
  | 'Disorder'
  // Artillery-only formations
  | 'Limbered'
  | 'Unlimbered'
  | 'w_infantry';

// Common terrain types used in fire defense
export type Terrain = 
  | 'Clear_Marsh'
  | 'Sunken_Rd_Cultivated_Village'
  | 'Walled_Farm_Church'
  | 'Woods_Town';

export type FrenchUnitClass = 
  | 'Ligne'
  | 'Légère'
  | 'Young Gd'
  | 'Gd (grenadiers & Chasseurs)'
  | 'Sappeurs (line & Gd)'
  | 'Gd Marin'
  | 'Swiss';

export type PrussianUnitClass = 
  | 'Fusiliers'
  | 'Shutzen'
  | 'Jäger'
  | 'Musketeers'
  | 'Landwehr';

export type UnitClass<N extends Nationality> = 
  N extends 'French' ? FrenchUnitClass :
  N extends 'Prussian' ? PrussianUnitClass :
  never;
