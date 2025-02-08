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
    return stack.units.reduce((total, unit) => {
        return total + calculateUnitFireValue(unit, isOpportunityFire);
    }, 0);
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

    let fireValue = 0;

    if (fireEffect === "Printed") {
        fireValue = unit.printedFireValue;
    } else if (fireEffect === "NP") {
        return 0;
    } else {
        const multiplier = parseFloat(fireEffect.replace('x', ''));
        
        switch (unit.formation) {
            case 'Line':
                // Max of 4 increments for line * multiplier
                fireValue = Math.min(4, unit.printedIncrements) * multiplier;
                break;
            case 'Skirmish':
                // Max of 3 increments for skirmish * multiplier
                fireValue = Math.min(3, unit.printedIncrements) * multiplier;
                break;
            case 'Carre':
                // (Up to 9 increments x multiplier + artillery) / 3
                const effectiveIncrements = Math.min(9, unit.printedIncrements);
                fireValue = Math.floor((effectiveIncrements * multiplier + (unit.artilleryIncrements || 0)) / 3);
                break;
            case 'Road_Column':
            case 'Rout':
                return 0;
            default:
                // Column, General Order use printed value
                fireValue = unit.printedFireValue;
        }
    }

    // Apply single increment penalty
    if (unit.printedIncrements === 1 && ['Column', 'General'].includes(unit.formation)) {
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
    
    return defenseValue;
}

function calculateStackFireDefense(targetStack: Stack, attackingStacks: Stack[]): number {
    const massedTargetModifier = getMassedTargetModifier(targetStack);
    const targetUnit = targetStack.units[0];
    
    // Check for enfilade - use column defense if any attacking stack is firing from flank
    if (targetUnit.formation === 'Line' && 
        attackingStacks.some(stack => stack.facing === 'flank')) {
        const unitWithColumnFormation = {
            ...targetUnit,
            formation: 'Column' as Formation
        };
        return getBaseFireDefense(unitWithColumnFormation);
    }

    // Check for doubled files in line
    if (targetUnit.formation === 'Line' && getTotalIncrements(targetStack) > 6) {
        const unitWithColumnFormation = {
            ...targetUnit,
            formation: 'Column' as Formation
        };
        return getBaseFireDefense(unitWithColumnFormation);
    }

    // Check for large square
    if (targetUnit.formation === 'Carre' && getTotalIncrements(targetStack) > 9) {
        return 4;
    }

    return getBaseFireDefense(targetUnit);
}

function getTotalIncrements(stack: Stack): number {
    return stack.units.reduce((total, unit) => total + unit.printedIncrements, 0);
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