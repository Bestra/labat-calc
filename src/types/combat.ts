import { InfantryFormation, CavalryFormation, ArtilleryFormation, FireDefenseValue } from './fire-defense';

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

export type UnitFacing = 'front' | 'flank' | 'rear';

export type Stack = {
    units: Unit[];
    facing: UnitFacing;
    hex: {
        terrain: Terrain;
        // Optional coordinates if we need them later
        x?: number;
        y?: number;
    };
    isTargetOfDefender?: boolean;
};

export type Unit = {
    nationality: Nationality;
    unitClass: UnitClass<Nationality>;
    unitType: UnitType;
    formation: Formation;
    printedIncrements: number;
    printedFireValue: number;
    meleeValue: number; // Added melee value
    artilleryIncrements?: number; // For units in square with artillery
    losses: number; // Track combat losses
    hex: {
        terrain: Terrain;
        x?: number;
        y?: number;
    };
};

// Add specific formation types for each unit type
export type InfantryUnit = Unit & {
    unitType: 'Infantry';
    formation: InfantryFormation;
};

export type CavalryUnit = Unit & {
    unitType: 'Cavalry';
    formation: CavalryFormation;
};

export type ArtilleryUnit = Unit & {
    unitType: 'Artillery';
    formation: ArtilleryFormation;
};

export type FireCombatResult = {
    odds: number;
    diceModifier: number;
    targetDensityModifier: number;
    enfiladeModifier: boolean;
    effectiveFireDefense: number;
    effectiveFireValue: number;
};
