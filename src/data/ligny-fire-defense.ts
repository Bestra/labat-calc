import { Terrain } from '../types/combat';
import { InfantryFormation, CavalryFormation, ArtilleryFormation, FireDefenseValue } from '../types/fire-defense';

const InfantryFireDefense: Record<InfantryFormation, Record<Terrain, FireDefenseValue>> = {
  Column: {
    Clear_Marsh: 6,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: null,
    Woods_Town: null
  },
  Line: {
    Clear_Marsh: 9,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: null,
    Woods_Town: null
  },
  Carre: {
    Clear_Marsh: 6,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: 20,
    Woods_Town: null
  },
  General: {
    Clear_Marsh: null,
    Sunken_Rd_Cultivated_Village: null,
    Walled_Farm_Church: null,
    Woods_Town: 14
  },
  Skirmish: {
    Clear_Marsh: 14,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: null,
    Woods_Town: 16
  },
  Disorder: {
    Clear_Marsh: 8,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: 20,
    Woods_Town: 14
  },
  Rout: {
    Clear_Marsh: 14,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: 20,
    Woods_Town: 12
  },
  Road_Column: {
    Clear_Marsh: 4,
    Sunken_Rd_Cultivated_Village: "16*", // *1
    Walled_Farm_Church: "14**", // *3
    Woods_Town: 12
  }
};

const CavalryFireDefense: Record<CavalryFormation, Record<Terrain, FireDefenseValue>> = {
  Column: {
    Clear_Marsh: "6/NP",
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: null,
    Woods_Town: null
  },
  Line: {
    Clear_Marsh: "9/NP",
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: null,
    Woods_Town: null
  },
  General: {
    Clear_Marsh: null,
    Sunken_Rd_Cultivated_Village: null,
    Walled_Farm_Church: null,
    Woods_Town: 10
  },
  Skirmish: {
    Clear_Marsh: 12,
    Sunken_Rd_Cultivated_Village: "+2",
    Walled_Farm_Church: null,
    Woods_Town: 14
  },
  Rout: {
    Clear_Marsh: 12,
    Sunken_Rd_Cultivated_Village: "NP/14",
    Walled_Farm_Church: null,
    Woods_Town: 14
  },
  Road_Column: {
    Clear_Marsh: 6,
    Sunken_Rd_Cultivated_Village: "16*", // *1
    Walled_Farm_Church: "10**", // *3
    Woods_Town: 10
  }
};

const ArtilleryFireDefense: Record<ArtilleryFormation, Record<Terrain, FireDefenseValue>> = {
  Limbered: {
    Clear_Marsh: "6/NP",
    Sunken_Rd_Cultivated_Village: 16,
    Walled_Farm_Church: 10,
    Woods_Town: 14
  },
  Unlimbered: {
    Clear_Marsh: "8/NP",
    Sunken_Rd_Cultivated_Village: "NP",
    Walled_Farm_Church: "NP",
    Woods_Town: 10
  },
  w_infantry: {
    Clear_Marsh: "6/NP",
    Sunken_Rd_Cultivated_Village: "NP/12",
    Walled_Farm_Church: "NP",
    Woods_Town: 12
  }
};

// Notes object to store the footnotes
const FireDefenseNotes = {
  note1: "When in road column and fired on laterally, 4 when fired on down the road",
  note2: "Formations add 1 to the Fire Attack die roll for every increment in a target hex, over 9",
  note3: "While passing in the street"
};

export function getInfantryFireDefense(
  formation: InfantryFormation,
  terrain: Terrain
): FireDefenseValue {
  return InfantryFireDefense[formation]?.[terrain] ?? null;
}

export function getCavalryFireDefense(
  formation: CavalryFormation,
  terrain: Terrain
): FireDefenseValue {
  return CavalryFireDefense[formation]?.[terrain] ?? null;
}

export function getArtilleryFireDefense(
  formation: ArtilleryFormation,
  terrain: Terrain
): FireDefenseValue {
  return ArtilleryFireDefense[formation]?.[terrain] ?? null;
}

// Helper function to check if a unit is in road column
function isRoadColumnSpecialCase(value: string) {
  return value.includes('*');
}

// Example usage:
// const infantryDefense = getInfantryFireDefense('Column', 'Clear_Marsh'); // Returns 6
// const cavalryDefense = getCavalryFireDefense('Line', 'Clear_Marsh'); // Returns "9/NP"
// const artilleryDefense = getArtilleryFireDefense('Limbered', 'Clear_Marsh'); // Returns "6/NP"