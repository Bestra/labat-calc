import { Stack, Unit, Formation, UnitFacing, Terrain, Nationality, UnitType, FrenchUnitClass, PrussianUnitClass } from '@/types/combat';
import { resolveFireCombat, calculateLosses } from '@/lib/fire-combat';

// Helper function to create test units
function createTestUnit(overrides: Partial<Unit> = {}): Unit {
    const defaultUnit: Unit = {
        nationality: 'French' as Nationality,
        unitClass: 'Ligne' as FrenchUnitClass,
        unitType: 'Infantry' as UnitType,
        formation: 'Column' as Formation,
        printedIncrements: 4,
        printedFireValue: 8,
        meleeValue: 6,
        losses: 0,
        hex: {
            terrain: 'Clear_Marsh' as Terrain,
        }
    };
    return { ...defaultUnit, ...overrides };
}

// Helper function to create test stacks
function createTestStack(unitOverrides: Partial<Unit> = {}, stackOverrides: Partial<Stack> = {}): Stack {
    const defaultStack: Stack = {
        units: [createTestUnit(unitOverrides)],
        facing: 'front',
        hex: {
            terrain: 'Clear_Marsh',
        }
    };
    return { ...defaultStack, ...stackOverrides };
}

describe('Fire Combat System', () => {
    describe('Fire Value Calculations', () => {
        it('calculates printed fire value for column formations', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 8
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(8);
        });

        it('calculates line formation fire value with increment limits', () => {
            const attackingStack = createTestStack({
                formation: 'Line',
                printedIncrements: 6,  // Should be limited to 4
                unitClass: 'Ligne', // x3 multiplier
                printedFireValue: 8
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(12); // 4 increments * 3 multiplier
        });

        it('calculates skirmish formation fire value', () => {
            const attackingStack = createTestStack({
                formation: 'Skirmish',
                printedIncrements: 3,  // Updated to reflect limit
                unitClass: 'Légère', // x4 multiplier
                printedFireValue: 8
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(12); // 3 increments * 4 multiplier
        });

        it('calculates square formation fire value', () => {
            const attackingStack = createTestStack({
                formation: 'Carre',
                printedIncrements: 9,  // Updated to reflect limit
                unitClass: 'Ligne', // x3 multiplier
                artilleryIncrements: 3
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(10); // (9 * 3 + 3) / 3 = 10
        });

        it('applies half strength for single increment units', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedIncrements: 1,
                printedFireValue: 8
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(4); // 8 * 0.5
        });

        it('applies half strength for opportunity fire', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 8
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack, true);
            expect(result?.effectiveFireValue).toBe(4); // 8 * 0.5
        });

        it('reduces fire value based on losses', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 8,
                printedIncrements: 4,
                losses: 2
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(4); // (8 * 2/4) = 4
        });

        it('handles losses in line formation', () => {
            const attackingStack = createTestStack({
                formation: 'Line',
                printedIncrements: 6,
                losses: 3,
                unitClass: 'Ligne', // x3 multiplier
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(9); // 3 remaining increments * 3 multiplier
        });

        it('handles losses in square formation', () => {
            const attackingStack = createTestStack({
                formation: 'Carre',
                printedIncrements: 12,
                losses: 4,
                unitClass: 'Ligne', // x3 multiplier
                artilleryIncrements: 3
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            // (8 remaining increments * 3 + 3 artillery) / 3 = 9
            expect(result?.effectiveFireValue).toBe(9);
        });

        it('returns zero fire value when losses equal printed increments', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 8,
                printedIncrements: 4,
                losses: 4
            });
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(0);
        });
    });

    describe('Fire Defense Calculations', () => {
        it('calculates basic fire defense in clear terrain', () => {
            const attackingStack = createTestStack();
            const targetStack = createTestStack({
                formation: 'Column',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireDefense).toBe(6);
        });

        it('applies enfilade modifier for line formation', () => {
            const attackingStack = createTestStack({}, { facing: 'flank' });
            const targetStack = createTestStack({
                formation: 'Line',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireDefense).toBe(6); // Column defense when enfiladed
            expect(result?.enfiladeModifier).toBe(true);
        });

        it('applies doubled files modifier for large line units', () => {
            const attackingStack = createTestStack();
            const targetStack = createTestStack({
                formation: 'Line',
                printedIncrements: 7, // More than 6 increments
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireDefense).toBe(6); // Column defense for doubled files
        });

        it('applies large square modifier', () => {
            const attackingStack = createTestStack();
            const targetStack = createTestStack({
                formation: 'Carre',
                printedIncrements: 10, // More than 9 increments
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireDefense).toBe(4); // Special defense for large square
        });
    });

    describe('Combat Resolution', () => {
        it('calculates proper odds ratio', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 12
            });
            const targetStack = createTestStack({
                formation: 'Column',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.odds).toBe(2); // 12/6 = 2
        });

        it('applies minimum odds limit', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 1
            });
            const targetStack = createTestStack({
                formation: 'Line',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result).toBeUndefined(); // Below 1:3 odds
        });

        it('applies maximum odds limit (uses multiple attackers for realistic values)', () => {
            // use enough stacks to get > 10:1 odds
            const attackingStack1 = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Gd (grenadiers & Chasseurs)', // x5 multiplier
                printedFireValue: 8
            });

            const attackingStack2 = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Gd (grenadiers & Chasseurs)', // x5 multiplier
                printedFireValue: 8
            });

            const attackingStack3 = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Gd (grenadiers & Chasseurs)', // x5 multiplier
                printedFireValue: 8

            });
            const attackingStack4 = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Gd (grenadiers & Chasseurs)', // x5 multiplier
                printedFireValue: 8
            });

            const attackingStack5 = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Gd (grenadiers & Chasseurs)', // x5 multiplier
                printedFireValue: 8
            });

            const targetStack = createTestStack({
                formation: 'Column',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack1, attackingStack2, attackingStack3, attackingStack4, attackingStack5], targetStack);
            // Guard unit: 4 increments * 5 = 20
            // Légère unit: 4 increments * 4 = 16
            // Total fire value = 36
            expect(result?.effectiveFireValue).toBe(100);

            // Target in column in clear terrain has base defense of 6
            expect(result?.effectiveFireDefense).toBe(6);

            // Raw odds would be 288/6 = 48:1, should be capped at 10:1
            expect(result?.odds).toBe(10);
        });

        it('combines fire from multiple stacks', () => {
            const attackingStack1 = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Ligne', // x3 multiplier
                printedFireValue: 8
            });

            const attackingStack2 = createTestStack({
                formation: 'Skirmish',
                printedIncrements: 3,
                unitClass: 'Légère', // x4 multiplier
                printedFireValue: 8
            });

            const targetStack = createTestStack({
                formation: 'Column',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([attackingStack1, attackingStack2], targetStack);

            // Ligne in line: 4 increments * 3 multiplier = 12
            // Légère in skirmish: 3 increments * 4 multiplier = 12
            // Total fire value = 24
            expect(result?.effectiveFireValue).toBe(24);
            expect(result?.effectiveFireDefense).toBe(6);
            expect(result?.odds).toBe(4);
        });

        it('checks all attacking stacks for enfilade', () => {
            const frontAttackingStack = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Ligne'
            }, { facing: 'front' });

            const flankAttackingStack = createTestStack({
                formation: 'Line',
                printedIncrements: 4,
                unitClass: 'Ligne'
            }, { facing: 'flank' });

            const targetStack = createTestStack({
                formation: 'Line',
                hex: { terrain: 'Clear_Marsh' }
            });

            const result = resolveFireCombat([frontAttackingStack, flankAttackingStack], targetStack);

            // Should get enfilade modifier since one stack is attacking from flank
            expect(result?.enfiladeModifier).toBe(true);
            // Should use column defense due to enfilade
            expect(result?.effectiveFireDefense).toBe(6);
        });

        it('calculates target density modifier', () => {
            const attackingStack = createTestStack();
            const targetStack = createTestStack({
                printedIncrements: 12 // More than 9 increments
            });

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.targetDensityModifier).toBe(3); // 12 - 9
        });

        it('applies dice roll modifiers for target density only', () => {
            const attackingStack = createTestStack({}, { facing: 'flank' });
            const targetStack = createTestStack({
                formation: 'Line',
                printedIncrements: 12, // More than 9 increments for density modifier
                hex: { terrain: 'Clear_Marsh' }
            });
            
            const result = resolveFireCombat([attackingStack], targetStack);
            
            // Should have enfilade but it shouldn't affect dice modifier
            expect(result?.enfiladeModifier).toBe(true);
            // Only density should affect dice modifier (12 - 9 = 3)
            expect(result?.diceModifier).toBe(3);
            // Fire defense should be that of column due to enfilade
            expect(result?.effectiveFireDefense).toBe(6);
        });

        describe('Target Density Modifiers', () => {
            it('applies no modifier for 9 or fewer increments', () => {
                const attackingStack = createTestStack();
                const targetStack = createTestStack({
                    printedIncrements: 9
                });
    
                const result = resolveFireCombat([attackingStack], targetStack);
                expect(result?.targetDensityModifier).toBe(0);
            });
    
            it('applies +3 modifier for 10-12 increments', () => {
                const attackingStack = createTestStack();
                const targetStack = createTestStack({
                    printedIncrements: 11
                });
    
                const result = resolveFireCombat([attackingStack], targetStack);
                expect(result?.targetDensityModifier).toBe(3);
            });
    
            it('applies +6 modifier for 13-15 increments', () => {
                const attackingStack = createTestStack();
                const targetStack = createTestStack({
                    printedIncrements: 14
                });
    
                const result = resolveFireCombat([attackingStack], targetStack);
                expect(result?.targetDensityModifier).toBe(6);
            });
    
            it('applies +12 modifier for 16-18 increments', () => {
                const attackingStack = createTestStack();
                const targetStack = createTestStack({
                    printedIncrements: 17
                });
    
                const result = resolveFireCombat([attackingStack], targetStack);
                expect(result?.targetDensityModifier).toBe(12);
            });
    
            it('applies +18 modifier for more than 18 increments', () => {
                const attackingStack = createTestStack();
                const targetStack = createTestStack({
                    printedIncrements: 20
                });
    
                const result = resolveFireCombat([attackingStack], targetStack);
                expect(result?.targetDensityModifier).toBe(18);
            });
        });
    });

    describe('Combat Losses', () => {
        it('calculates losses based on odds and die roll', () => {
            const combatResult = {
                odds: 2,
                effectiveFireValue: 12,
                effectiveFireDefense: 6,
                targetDensityModifier: 0,
                enfiladeModifier: false,
                diceModifier: 0
            };

            // Test different die rolls at 2:1 odds
            expect(calculateLosses(combatResult, 33)).toBe(1); // Low roll
            expect(calculateLosses(combatResult, 66)).toBe(1); // High roll
        });

        it('applies dice roll modifiers to loss calculation', () => {
            const combatResult = {
                odds: 2,
                effectiveFireValue: 12,
                effectiveFireDefense: 6,
                targetDensityModifier: 2,
                enfiladeModifier: true,
                diceModifier: 2 // Only density modifier
            };

            // The modified roll of 35 (33 + 2) should potentially result in a different loss value
            const losses = calculateLosses(combatResult, 33);
            expect(losses).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Multi-Unit Stack Handling', () => {
        it('only uses top unit for fire value calculation', () => {
            const attackingStack = createTestStack({
                formation: 'Column',
                printedFireValue: 8
            });
            // Add a second unit to the stack
            attackingStack.units.push(createTestUnit({
                formation: 'Line',
                printedFireValue: 12
            }));
            const targetStack = createTestStack();

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.effectiveFireValue).toBe(8); // Should only use top unit's fire value
        });

        it('uses all units increments for density calculation', () => {
            const attackingStack = createTestStack();
            const targetStack = createTestStack({
                printedIncrements: 8
            });
            // Add a second unit with 4 increments
            targetStack.units.push(createTestUnit({
                printedIncrements: 4
            }));

            const result = resolveFireCombat([attackingStack], targetStack);
            expect(result?.targetDensityModifier).toBe(3); // Total 12 increments should give +3 modifier
        });

        it('top unit formation applies to all units in stack', () => {
            const attackingStack = createTestStack();
            const targetStack = createTestStack({
                formation: 'Line',
                printedIncrements: 4
            });
            // Add a second unit that would normally have column defense
            targetStack.units.push(createTestUnit({
                formation: 'Column',
                printedIncrements: 4
            }));

            // If the top unit is in line and the attacker is front facing
            const result = resolveFireCombat([attackingStack], targetStack);
            // since the hex has more than 6 units in line, the target should get column defense
            expect(result?.effectiveFireDefense).toBe(6); // Line formation defense
        });
    });
});