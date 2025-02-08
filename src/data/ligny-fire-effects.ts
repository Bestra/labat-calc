const LignyFireEffects = {
    French: {
      Ligne: {
        Column: "Printed",
        Line: "x3",
        Carre: "x3", 
        General: "Printed",
        Skirmish: "NP"
      },
      Légère: {
        Column: "Printed",
        Line: "x4",
        Carre: "x4",
        General: "Printed", 
        Skirmish: "x4"
      },
      "Young Gd": {
        Column: "Printed",
        Line: "x4",
        Carre: "x4",
        General: "Printed",
        Skirmish: "x4"
      },
      "Gd (grenadiers & Chasseurs)": {
        Column: "Printed",
        Line: "x5",
        Carre: "x4",
        General: "Printed",
        Skirmish: "x4"
      },
      "Sappeurs (line & Gd)": {
        Column: "Printed", 
        Line: "x3",
        Carre: "x3",
        General: "Printed",
        Skirmish: "NP"
      },
      "Gd Marin": {
        Column: "Printed",
        Line: "x3", 
        Carre: "x3",
        General: "Printed",
        Skirmish: "NP"
      },
      Swiss: {
        Column: "Printed",
        Line: "x3",
        Carre: "x3", 
        General: "Printed",
        Skirmish: "NP"
      }
    },
    Prussian: {
      Fusiliers: {
        Column: "Printed",
        Line: "x2",
        Carre: "x2",
        General: "Printed",
        Skirmish: "x3"
      },
      Shutzen: {
        Column: "Printed",
        Line: "x4",
        Carre: "x4",
        General: "Printed",
        Skirmish: "x4 R"
      },
      Jäger: {
        Column: "Printed",
        Line: "x3",
        Carre: "x3",
        General: "Printed",
        Skirmish: "x3"
      },
      Musketeers: {
        Column: "Printed",
        Line: "x2",
        Carre: "x2",
        General: "Printed",
        Skirmish: "NP"
      },
      Landwehr: {
        Column: "Printed",
        Line: "x1.5",
        Carre: "x1.5",
        General: "Printed",
        Skirmish: "NP"
      }
    }
  };
  
  // Helper function to get fire effect multiplier
  export function getFireEffect(
    nationality: keyof typeof LignyFireEffects,
    unitType: string,
    formation: string
  ): string | null {
    // Special case for Disorder - use printed value which will be halved later
    if (formation === 'Disorder') {
      return 'Printed';
    }

    try {
      const effectsForNation = LignyFireEffects[nationality];
      if (!effectsForNation) return null;
  
      const effectsForUnitType = effectsForNation[unitType as keyof typeof effectsForNation];
      if (!effectsForUnitType) return null;
  
      return effectsForUnitType[formation as keyof typeof effectsForUnitType] ?? null;
    } catch (error) {
      return null;
    }
  }
  
  // Example usage:
  // const fireEffect = getFireEffect('French', 'Ligne', 'Line'); // Returns "x3"
  // const invalidEffect = getFireEffect('French', 'Invalid', 'Line'); // Returns null