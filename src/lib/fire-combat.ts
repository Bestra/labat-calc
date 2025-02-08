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

function calculateStackFireValue(stack: Stack, isOpportunityFire: boolean = false): number {
    return stack.units.reduce((total, unit) => {
        return total + calculateUnitFireValue(unit, isOpportunityFire);
    }, 0);
}

function calculateUnitFireValue(unit: Unit, isOpportunityFire: boolean): number {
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
                // Max of 4 increments for line
                fireValue = Math.min(4, unit.increments) * multiplier;
                break;
            case 'Skirmish':
                // Max of 3 increments for skirmish
                fireValue = Math.min(3, unit.increments) * multiplier;
                break;
            case 'Carre':
                // (Up to 9 increments x multiplier + artillery) / 3
                const effectiveIncrements = Math.min(9, unit.increments);
                fireValue = Math.floor((effectiveIncrements * multiplier + (unit.artilleryIncrements || 0)) / 3);
                break;
            case 'Disorder':
                fireValue = Math.floor(unit.printedFireValue * 0.5);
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
    if (unit.increments === 1 && ['Column', 'General', 'Disorder'].includes(unit.formation)) {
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

function calculateStackFireDefense(targetStack: Stack, attackingStack: Stack): number {
    const massedTargetModifier = getMassedTargetModifier(targetStack);
    const baseFireDefense = getBaseFireDefense(targetStack.units[0]);
    
    if (targetStack.units[0].formation === 'Line' && attackingStack.facing === 'flank') {
        const unitWithColumnFormation = {
            ...targetStack.units[0],
            formation: 'Column' as Formation
        };
        return getBaseFireDefense(unitWithColumnFormation);
    }

    if (targetStack.units[0].formation === 'Line' && getTotalIncrements(targetStack) > 6) {
        const unitWithColumnFormation = {
            ...targetStack.units[0],
            formation: 'Column' as Formation
        };
        return getBaseFireDefense(unitWithColumnFormation);
    }

    if (targetStack.units[0].formation === 'Carre' && getTotalIncrements(targetStack) > 9) {
        return 4;
    }

    return baseFireDefense;
}

function getTotalIncrements(stack: Stack): number {
    return stack.units.reduce((total, unit) => total + unit.increments, 0);
}

function getMassedTargetModifier(stack: Stack): number {
    const totalIncrements = getTotalIncrements(stack);
    if (totalIncrements <= 9) return 0;
    return totalIncrements - 9;
}

export function resolveFireCombat(
    attackingStack: Stack, 
    targetStack: Stack, 
    isOpportunityFire: boolean = false
): FireCombatResult | undefined {
    const fireValue = calculateStackFireValue(attackingStack, isOpportunityFire);
    const fireDefense = calculateStackFireDefense(targetStack, attackingStack);
    
    // Calculate odds (15.4)
    const rawOdds = fireValue / fireDefense;
    
    // Apply odds limits (15.4.3)
    if (rawOdds < 0.33) return undefined; // Not permitted below 1:3
    
    // Cap the odds at 10:1 as per rule 15.4.3
    const cappedOdds = rawOdds > 10 ? 10 : rawOdds;

    const targetDensityModifier = getMassedTargetModifier(targetStack);
    const enfiladeModifier = attackingStack.facing === 'flank' && 
                            targetStack.units[0].formation === 'Line';

    return {
        odds: Number(cappedOdds.toFixed(2)), // Ensure we get a clean number for comparison
        effectiveFireValue: fireValue,
        effectiveFireDefense: fireDefense,
        targetDensityModifier,
        enfiladeModifier,
        diceModifier: targetDensityModifier + (enfiladeModifier ? 1 : 0)
    };
}

export function calculateLosses(
    combatResult: FireCombatResult,
    dieRoll: number
): number {
    const modifiedRoll = dieRoll + combatResult.diceModifier;
    return calculateFireCombatLoss(combatResult.odds, modifiedRoll);
}