import { Stack, Formation, Unit, FireCombatResult, InfantryUnit, CavalryUnit, ArtilleryUnit, UnitType } from '@/types/combat';
import { InfantryFormation, CavalryFormation, ArtilleryFormation, FireDefenseValue } from '@/types/fire-defense';
import { getFireEffect } from '@/data/ligny-fire-effects';
import { getInfantryFireDefense, getCavalryFireDefense, getArtilleryFireDefense } from '@/data/ligny-fire-defense';
import { calculateFireCombatLoss } from '@/data/fire-combat-losses';

// Type guard functions to handle unit type checking
function isInfantryUnit(unit: Unit): unit is InfantryUnit {
    return unit.unitType === 'Infantry';
}

function isCavalryUnit(unit: Unit): unit is CavalryUnit {
    return unit.unitType === 'Cavalry';
}

function isArtilleryUnit(unit: Unit): unit is ArtilleryUnit {
    return unit.unitType === 'Artillery';
}

export function calculateStackFireValue(stack: Stack, isOpportunityFire: boolean = false): number {
    // Only use top unit for fire value, ignoring other units in stack
    if (stack.units.length === 0) return 0;
    return calculateUnitFireValue(stack.units[0], isOpportunityFire);
}

function calculateUnitFireValue(unit: Unit, isOpportunityFire: boolean): number {
    // Handle Disorder case first since it's a special case
    if (unit.formation === 'Disorder') {
        return Math.floor(unit.printedFireValue * 0.5);
    }

    const fireEffect = getFireEffect(
        unit.nationality, 
        unit.unitClass, 
        unit.formation
    );
    if (!fireEffect) return 0;

    // Return 0 if losses equal or exceed printed increments
    const effectiveIncrements = Math.max(0, unit.printedIncrements - (unit.losses || 0));
    if (effectiveIncrements <= 0) return 0;

    let fireValue = 0;

    if (fireEffect === "Printed") {
        // Scale fire value by remaining increments
        fireValue = Math.floor((unit.printedFireValue * effectiveIncrements) / unit.printedIncrements);
    } else if (fireEffect === "NP") {
        return 0;
    } else {
        const multiplier = parseFloat(fireEffect.replace('x', ''));
        
        switch (unit.formation) {
            case 'Line':
                // Max of 4 increments for line * multiplier
                fireValue = Math.min(4, effectiveIncrements) * multiplier;
                break;
            case 'Skirmish':
                // Max of 3 increments for skirmish * multiplier
                fireValue = Math.min(3, effectiveIncrements) * multiplier;
                break;
            case 'Carre':
                // (Up to 9 increments x multiplier + artillery) / 3
                const maxIncrements = Math.min(9, effectiveIncrements);
                fireValue = Math.floor((maxIncrements * multiplier + (unit.artilleryIncrements || 0)) / 3);
                break;
            case 'Road_Column':
            case 'Rout':
                return 0;
            default:
                // Column, General Order use printed value scaled by remaining increments
                fireValue = Math.floor((unit.printedFireValue * effectiveIncrements) / unit.printedIncrements);
        }
    }

    // Apply single increment penalty
    if (effectiveIncrements === 1 && ['Column', 'General'].includes(unit.formation)) {
        fireValue = Math.floor(fireValue * 0.5);
    }

    // Apply opportunity fire penalty
    if (isOpportunityFire) {
        fireValue = Math.floor(fireValue * 0.5);
    }

    return fireValue;
}

function getBaseFireDefense(unit: Unit): number {
    const terrain = unit.hex.terrain;
    let defenseValue: FireDefenseValue = null;

    if (isInfantryUnit(unit)) {
        defenseValue = getInfantryFireDefense(unit.formation, terrain);
    } else if (isCavalryUnit(unit)) {
        defenseValue = getCavalryFireDefense(unit.formation, terrain);
    } else if (isArtilleryUnit(unit)) {
        defenseValue = getArtilleryFireDefense(unit.formation, terrain);
    }

    if (defenseValue === null) return 6;
    
    if (typeof defenseValue === 'string') {
        if (defenseValue.startsWith('+')) {
            return 6 + parseInt(defenseValue.substring(1));
        }
        // Handle other string cases like "NP" or special rules
        return 6;
    }
    
    // Line formation in clear terrain gets +2 defense
    if (unit.formation === 'Line' && terrain === 'Clear_Marsh') {
        return 8;
    }
    
    return defenseValue;
}

function calculateStackFireDefense(targetStack: Stack, attackingStacks: Stack[]): number {
    const topUnit = targetStack.units[0];
    if (!topUnit) return 6;
    
    // Check for enfilade - use column defense if any attacking stack is firing from flank
    if (topUnit.formation === 'Line' && 
        attackingStacks.some(stack => stack.facing === 'flank')) {
        return getBaseFireDefense({ ...topUnit, formation: 'Column' });
    }

    // Check for doubled files in line
    if (topUnit.formation === 'Line' && getTotalIncrements(targetStack) > 6) {
        return getBaseFireDefense({ ...topUnit, formation: 'Column' });
    }

    // Check for large square
    if (topUnit.formation === 'Carre' && getTotalIncrements(targetStack) > 9) {
        return 4;
    }

    // Line formation in clear terrain gets +2 defense
    if (topUnit.formation === 'Line' && topUnit.hex.terrain === 'Clear_Marsh') {
        return 8;
    }

    // Use top unit's formation for defense value
    return getBaseFireDefense(topUnit);
}

function getTotalIncrements(stack: Stack): number {
    return stack.units.reduce((total, unit) => total + Math.max(0, unit.printedIncrements - (unit.losses || 0)), 0);
}

function getMassedTargetModifier(stack: Stack): number {
    const totalIncrements = getTotalIncrements(stack);
    if (totalIncrements <= 9) return 0;
    
    if (totalIncrements > 18) return 18;
    if (totalIncrements >= 16) return 12;
    if (totalIncrements >= 13) return 6;
    return 3; // For 10-12 increments
}

export function resolveFireCombat(
    attackingStacks: Stack[], 
    targetStack: Stack, 
    isOpportunityFire: boolean = false
): FireCombatResult | undefined {
    // Calculate total fire value from all attacking stacks
    const totalFireValue = attackingStacks.reduce((total, stack) => {
        return total + calculateStackFireValue(stack, isOpportunityFire);
    }, 0);
    
    // If there's no fire value (due to losses or formation), return a result with 0s
    if (totalFireValue === 0) {
        return {
            odds: 0,
            effectiveFireValue: 0,
            effectiveFireDefense: calculateStackFireDefense(targetStack, attackingStacks),
            targetDensityModifier: getMassedTargetModifier(targetStack),
            enfiladeModifier: false,
            diceModifier: 0
        };
    }
    
    const fireDefense = calculateStackFireDefense(targetStack, attackingStacks);
    
    // Calculate odds (15.4)
    const rawOdds = totalFireValue / fireDefense;
    
    // Apply odds limits (15.4.3)
    if (rawOdds < 0.33) return undefined; // Not permitted below 1:3
    
    // Cap the odds at 10:1 as per rule 15.4.3
    const cappedOdds = Math.min(rawOdds, 10);

    const targetDensityModifier = getMassedTargetModifier(targetStack);
    
    // Enfilade is handled in fire defense calculation, not as a die modifier
    const enfiladeModifier = attackingStacks.some(stack => 
        stack.facing === 'flank' && targetStack.units[0].formation === 'Line'
    );

    return {
        odds: Number(cappedOdds.toFixed(2)),
        effectiveFireValue: totalFireValue,
        effectiveFireDefense: fireDefense,
        targetDensityModifier,
        enfiladeModifier,
        // Only target density affects the die roll modifier
        diceModifier: targetDensityModifier
    };
}

export function calculateLosses(
    combatResult: FireCombatResult,
    dieRoll: number
): number {
    const modifiedRoll = dieRoll + combatResult.diceModifier;
    return calculateFireCombatLoss(combatResult.odds, modifiedRoll);
}