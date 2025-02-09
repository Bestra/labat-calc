import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Stack, Unit, Formation, Nationality, UnitType, FireCombatResult, FrenchUnitClass, PrussianUnitClass, Terrain, UnitFacing } from '@/types/combat';
import { resolveFireCombat, calculateStackFireValue, calculateLosses } from '@/lib/fire-combat';
import { getFireEffect } from '@/data/ligny-fire-effects';

interface ModifierProps {
  label: string;
  tooltip: string;
}

function Modifier({ label, tooltip }: ModifierProps) {
  return (
    <span 
      className="inline-flex items-center px-2 py-1 rounded bg-blue-100 text-blue-800 text-sm mr-2 cursor-help"
      title={tooltip}
    >
      {label}
    </span>
  );
}

// Constants for select options
const NATIONALITIES: Nationality[] = ['French', 'Prussian'];
const UNIT_TYPES: UnitType[] = ['Infantry', 'Cavalry', 'Artillery'];
const FORMATIONS: Formation[] = ['Column', 'Line', 'General', 'Skirmish', 'Carre', 'Disorder', 'Rout', 'Road_Column', 'Limbered', 'Unlimbered', 'w_infantry'];
const FRENCH_UNIT_CLASSES: FrenchUnitClass[] = ['Ligne', 'Légère', 'Young Gd', 'Gd (grenadiers & Chasseurs)', 'Sappeurs (line & Gd)', 'Gd Marin', 'Swiss'];
const PRUSSIAN_UNIT_CLASSES: PrussianUnitClass[] = ['Fusiliers', 'Shutzen', 'Jäger', 'Musketeers', 'Landwehr'];
const TERRAINS: Terrain[] = ['Clear_Marsh', 'Sunken_Rd_Cultivated_Village', 'Walled_Farm_Church', 'Woods_Town'];
const FACINGS: UnitFacing[] = ['front', 'flank', 'rear'];

const DEFAULT_UNIT: Unit = {
  nationality: 'French',
  unitClass: 'Ligne',
  unitType: 'Infantry',
  formation: 'Column',
  printedIncrements: 4,
  printedFireValue: 8,
  meleeValue: 6,
  losses: 0,
  hex: {
    terrain: 'Clear_Marsh',
  }
};

const DEFAULT_STACK: Stack = {
  units: [DEFAULT_UNIT],
  facing: 'front',
  hex: {
    terrain: 'Clear_Marsh',
  }
};

function createTestUnit(overrides: Partial<Unit> = {}): Unit {
  const defaultUnit: Unit = {
    nationality: 'French',
    unitClass: 'Ligne',
    unitType: 'Infantry',
    formation: 'Column',
    printedIncrements: 4,
    printedFireValue: 8,
    meleeValue: 6,
    losses: 0,
    hex: {
      terrain: 'Clear_Marsh',
    }
  };
  return { ...defaultUnit, ...overrides };
}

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

interface UnitEditorProps {
  unit: Unit;
  onChange: (updatedUnit: Unit) => void;
  nationality: Nationality;
}

function NumberInput({ value, onChange, min, max, label }: { 
  value: number, 
  onChange: (value: number) => void, 
  min: number, 
  max: number,
  label: string 
}) {
  const increment = () => onChange(Math.min(max, value + 1));
  const decrement = () => onChange(Math.max(min, value - 1));

  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <div className="flex border rounded overflow-hidden shadow-sm">
        <button 
          type="button"
          onClick={decrement}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 touch-manipulation text-lg font-medium"
        >
          −
        </button>
        <input 
          type="number"
          inputMode="numeric"
          pattern="[0-9]*"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const val = parseInt(e.target.value);
            if (!isNaN(val)) {
              onChange(Math.max(min, Math.min(max, val)));
            }
          }}
          className="w-full text-center p-2 text-lg"
        />
        <button 
          type="button"
          onClick={increment}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 touch-manipulation text-lg font-medium"
        >
          +
        </button>
      </div>
      <div className="text-xs text-gray-500 mt-1">
        Min: {min}, Max: {max}
      </div>
    </div>
  );
}

function UnitEditor({ unit, onChange, nationality }: UnitEditorProps) {
  // Get the correct unit classes based on nationality
  const unitClasses = React.useMemo(() => {
    return nationality === 'French' ? FRENCH_UNIT_CLASSES : PRUSSIAN_UNIT_CLASSES;
  }, [nationality]);
  
  // Fix: When nationality changes, always update the unit class
  React.useEffect(() => {
    // Always update unit class when nationality changes to ensure type safety
    onChange({
      ...unit,
      nationality, // Ensure nationality is set
      unitClass: nationality === 'French' ? FRENCH_UNIT_CLASSES[0] : PRUSSIAN_UNIT_CLASSES[0]
    });
  }, [nationality]);

  const showPrintedFireValue = useMemo(() => {
    // Always need printed value for these formations
    if (['Column', 'General', 'Disorder'].includes(unit.formation)) {
      return true;
    }
    
    // Check if this unit type/formation uses printed value in fire effects table
    const fireEffect = getFireEffect(nationality, unit.unitClass, unit.formation);
    return fireEffect === 'Printed';
  }, [unit.formation, nationality, unit.unitClass]);

  const handleChange = (field: keyof Unit, value: any) => {
    onChange({ ...unit, [field]: value });
  };

  const handleHexChange = (field: keyof typeof unit.hex, value: any) => {
    onChange({
      ...unit,
      hex: { ...unit.hex, [field]: value }
    });
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-sm font-medium">Unit Type</label>
          <select 
            value={unit.unitType}
            onChange={(e) => handleChange('unitType', e.target.value)}
            className="w-full border rounded p-2"
          >
            {UNIT_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Unit Class</label>
          <select 
            value={unit.unitClass}
            onChange={(e) => handleChange('unitClass', e.target.value)}
            className="w-full border rounded p-2"
          >
            {unitClasses.map(cls => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Formation</label>
          <select 
            value={unit.formation}
            onChange={(e) => handleChange('formation', e.target.value)}
            className="w-full border rounded p-2"
          >
            {FORMATIONS.map(formation => (
              <option key={formation} value={formation}>{formation}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Terrain</label>
          <select 
            value={unit.hex.terrain}
            onChange={(e) => handleHexChange('terrain', e.target.value)}
            className="w-full border rounded p-2"
          >
            {TERRAINS.map(terrain => (
              <option key={terrain} value={terrain}>{terrain.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <NumberInput
          label="Printed Increments"
          value={unit.printedIncrements}
          onChange={(value) => handleChange('printedIncrements', value)}
          min={1}
          max={20}
        />
        {showPrintedFireValue && (
          <NumberInput
            label="Printed Fire Value"
            value={unit.printedFireValue}
            onChange={(value) => handleChange('printedFireValue', value)}
            min={0}
            max={20}
          />
        )}
        {unit.formation === 'Carre' && (
          <NumberInput
            label="Artillery Increments"
            value={unit.artilleryIncrements || 0}
            onChange={(value) => handleChange('artilleryIncrements', value)}
            min={0}
            max={20}
          />
        )}
        <NumberInput
          label="Losses"
          value={unit.losses || 0}
          onChange={(value) => handleChange('losses', value)}
          min={0}
          max={unit.printedIncrements}
        />
        <NumberInput
          label="Melee Value"
          value={unit.meleeValue}
          onChange={(value) => handleChange('meleeValue', value)}
          min={0}
          max={20}
        />
      </div>
    </div>
  );
}

interface StackEditorProps {
  stack: Stack;
  onChange: (updatedStack: Stack) => void;
  onRemove?: () => void;
  showRemoveButton?: boolean;
  nationality: Nationality;
}

function UnitList({ units, onChange }: { units: Unit[], onChange: (units: Unit[]) => void }) {
  const moveUp = (index: number) => {
    if (index <= 0) return;
    const newUnits = [...units];
    [newUnits[index - 1], newUnits[index]] = [newUnits[index], newUnits[index - 1]];
    onChange(newUnits);
  };

  const moveDown = (index: number) => {
    if (index >= units.length - 1) return;
    const newUnits = [...units];
    [newUnits[index], newUnits[index + 1]] = [newUnits[index + 1], newUnits[index]];
    onChange(newUnits);
  };

  const removeUnit = (index: number) => {
    const newUnits = units.filter((_, i) => i !== index);
    onChange(newUnits);
  };

  return (
    <div className="space-y-4">
      {units.map((unit, index) => (
        <div key={index} className="border-t pt-4 relative">
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-medium">
              Unit {index + 1} {index === 0 && "(Top)"}
            </h4>
            <div className="space-x-2">
              {index > 0 && (
                <button
                  onClick={() => moveUp(index)}
                  className="px-2 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                  title="Move unit up in stack"
                >
                  ↑
                </button>
              )}
              {index < units.length - 1 && (
                <button
                  onClick={() => moveDown(index)}
                  className="px-2 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                  title="Move unit down in stack"
                >
                  ↓
                </button>
              )}
              {units.length > 1 && (
                <button
                  onClick={() => removeUnit(index)}
                  className="px-2 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                  title="Remove unit from stack"
                >
                  ×
                </button>
              )}
            </div>
          </div>
          <UnitEditor 
            unit={unit}
            onChange={(updatedUnit) => {
              const newUnits = [...units];
              newUnits[index] = updatedUnit;
              onChange(newUnits);
            }}
            nationality={unit.nationality}
          />
        </div>
      ))}
    </div>
  );
}

function StackSummary({ stack, isOpportunityFire = false }: { stack: Stack, isOpportunityFire?: boolean }) {
  const unit = stack.units[0];
  const totalIncrements = stack.units.reduce((sum, u) => sum + (u.printedIncrements - (u.losses || 0)), 0);
  
  // Calculate actual fire value using the combat system
  const effectiveFireValue = calculateStackFireValue(stack, isOpportunityFire);
  
  // Calculate defense using a dummy attacking stack that doesn't affect the target
  const dummyStack = createTestStack();
  const defenseResult = resolveFireCombat([dummyStack], stack);
  const effectiveDefense = defenseResult?.effectiveFireDefense || 6;
  
  return (
    <div className="p-3 bg-gray-50 rounded border">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <span className="text-gray-600">Formation:</span> {unit.formation}
        </div>
        <div>
          <span className="text-gray-600">Units:</span> {stack.units.length}
        </div>
        <div>
          <span className="text-gray-600">Fire Value:</span> {effectiveFireValue}
          {isOpportunityFire && <span className="text-xs text-gray-500 ml-1">(opp. fire)</span>}
        </div>
        <div>
          <span className="text-gray-600">Defense:</span> {effectiveDefense}
        </div>
        <div>
          <span className="text-gray-600">Total Inc.:</span> {totalIncrements}
        </div>
        <div>
          <span className="text-gray-600">Losses:</span> {unit.losses || 0}
        </div>
      </div>
    </div>
  );
}

function StackEditor({ stack, onChange, onRemove, showRemoveButton = false, nationality, isOpportunityFire = false }: StackEditorProps & { isOpportunityFire?: boolean }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  const handleUnitChange = (newUnits: Unit[]) => {
    onChange({ ...stack, units: newUnits });
  };

  const addUnit = () => {
    const newUnit = {
      ...DEFAULT_UNIT,
      nationality,
      unitClass: nationality === 'French' ? FRENCH_UNIT_CLASSES[0] : PRUSSIAN_UNIT_CLASSES[0]
    };
    onChange({
      ...stack,
      units: [...stack.units, newUnit]
    });
  };

  return (
    <div className="p-4 border rounded space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-gray-600 hover:text-gray-800"
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            {isCollapsed ? "+" : "-"}
          </button>
          <div>
            <label className="block text-sm font-medium">Facing</label>
            <select 
              value={stack.facing}
              onChange={(e) => onChange({ ...stack, facing: e.target.value as UnitFacing })}
              className="border rounded p-1"
            >
              {FACINGS.map(facing => (
                <option key={facing} value={facing}>{facing}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-x-2">
          <button 
            onClick={addUnit}
            className="bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
          >
            Add Unit
          </button>
          {showRemoveButton && onRemove && (
            <button 
              onClick={onRemove}
              className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
            >
              Remove Stack
            </button>
          )}
        </div>
      </div>
      
      {isCollapsed ? (
        <StackSummary stack={stack} isOpportunityFire={isOpportunityFire} />
      ) : (
        <UnitList 
          units={stack.units}
          onChange={handleUnitChange}
        />
      )}
    </div>
  );
}

function FireValueExplanation({ explanation, modifiers }: { explanation: string, modifiers: string[] }) {
  return (
    <div className="space-y-2">
      <div className="text-sm text-gray-600">
        <span className="font-medium">Base Calculation:</span> {explanation}
      </div>
      {modifiers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {modifiers.map((mod, index) => {
            if (mod.includes('single increment')) {
              return (
                <Modifier 
                  key={index}
                  label="Single Increment (×0.5)"
                  tooltip="Units with only 1 increment in Column, General Order, or Disorder fire at half strength"
                />
              );
            }
            if (mod.includes('opportunity')) {
              return (
                <Modifier
                  key={index}
                  label="Opportunity Fire (×0.5)"
                  tooltip="All opportunity fire is conducted at half strength"
                />
              );
            }
            return null;
          })}
        </div>
      )}
    </div>
  );
}

interface LossRange {
  low: number;
  high: number;
  loss: number;
}

function DiceRollTable({ odds, diceModifier }: { odds: number, diceModifier: number }) {
  // Fire combat table ranges for various odds ratios
  const getLossRanges = (odds: number): LossRange[] => {
    if (odds <= 0.33) return [];
    if (odds <= 0.4) return [{low: 65, high: 66, loss: 1}];
    if (odds <= 0.5) return [{low: 64, high: 66, loss: 1}];
    if (odds <= 0.67) return [{low: 62, high: 66, loss: 1}];
    if (odds <= 1) return [{low: 51, high: 66, loss: 1}];
    if (odds <= 1.5) return [{low: 42, high: 66, loss: 1}];
    if (odds <= 2) return [{low: 33, high: 66, loss: 1}];
    if (odds <= 2.5) return [
      {low: 26, high: 63, loss: 1},
      {low: 64, high: 66, loss: 2}
    ];
    if (odds <= 3) return [
      {low: 22, high: 55, loss: 1},
      {low: 56, high: 66, loss: 2}
    ];
    if (odds <= 4) return [
      {low: 13, high: 53, loss: 1},
      {low: 54, high: 66, loss: 2}
    ];
    if (odds <= 5) return [
      {low: 11, high: 44, loss: 1},
      {low: 45, high: 65, loss: 2},
      {low: 66, high: 66, loss: 3}
    ];
    if (odds <= 6) return [
      {low: 11, high: 32, loss: 1},
      {low: 33, high: 61, loss: 2},
      {low: 62, high: 66, loss: 3}
    ];
    if (odds <= 7) return [
      {low: 11, high: 22, loss: 1},
      {low: 23, high: 51, loss: 2},
      {low: 52, high: 66, loss: 3}
    ];
    if (odds <= 8) return [
      {low: 11, high: 14, loss: 1},
      {low: 15, high: 44, loss: 2},
      {low: 45, high: 65, loss: 3},
      {low: 66, high: 66, loss: 4}
    ];
    if (odds <= 9) return [
      {low: 11, high: 41, loss: 2},
      {low: 42, high: 62, loss: 3},
      {low: 63, high: 66, loss: 4}
    ];
    return [
      {low: 11, high: 25, loss: 2},
      {low: 26, high: 54, loss: 3},
      {low: 55, high: 64, loss: 4},
      {low: 65, high: 66, loss: 5}
    ];
  };

  const ranges = getLossRanges(odds);

  return (
    <div className="space-y-2 overflow-x-auto">
      <h4 className="font-medium sticky left-0">Loss Table</h4>
      <div className="min-w-[300px]">
        <div className="grid grid-cols-3 gap-2 text-sm bg-gray-50 p-2 sticky top-0">
          <div className="font-medium">Die Roll</div>
          <div className="font-medium">Modified</div>
          <div className="font-medium">Loss</div>
        </div>
        <div className="space-y-1 mt-1">
          {ranges.map((range, i) => (
            <div key={i} className="grid grid-cols-3 gap-2 text-sm py-1 border-b last:border-0 hover:bg-gray-50">
              <div>{range.low}-{range.high}</div>
              <div>{range.low + diceModifier}-{range.high + diceModifier}</div>
              <div>{range.loss} increment{range.loss !== 1 ? 's' : ''}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FireCombat() {
  const [dieRoll, setDieRoll] = useState<number>(0);
  const [attackingStacks, setAttackingStacks] = useState<Stack[]>([{ ...DEFAULT_STACK, isTargetOfDefender: false }]);
  const [targetStack, setTargetStack] = useState<Stack>(DEFAULT_STACK);
  const [combatResult, setCombatResult] = useState<FireCombatResult | undefined>();
  const [isOpportunityFire, setIsOpportunityFire] = useState(false);
  const [attackerNationality, setAttackerNationality] = useState<Nationality>('French');
  const [defenderNationality, setDefenderNationality] = useState<Nationality>('Prussian');

  // Update target stack when defender nationality changes
  React.useEffect(() => {
    setTargetStack(prevStack => ({
        ...prevStack,
        units: prevStack.units.map(unit => ({
            ...unit,
            nationality: defenderNationality,
            unitClass: defenderNationality === 'French' ? FRENCH_UNIT_CLASSES[0] : PRUSSIAN_UNIT_CLASSES[0]
        }))
    }));
  }, [defenderNationality]);

  // Update attacking stacks when attacker nationality changes
  React.useEffect(() => {
    setAttackingStacks(prevStacks => 
        prevStacks.map(stack => ({
            ...stack,
            units: stack.units.map(unit => ({
                ...unit,
                nationality: attackerNationality,
                unitClass: attackerNationality === 'French' ? FRENCH_UNIT_CLASSES[0] : PRUSSIAN_UNIT_CLASSES[0]
            }))
        }))
    );
  }, [attackerNationality]);

  const calculateCombat = () => {
    const result = resolveFireCombat(attackingStacks, targetStack, isOpportunityFire);
    setCombatResult(result);
  };

  const renderFireValueBreakdown = (stack: Stack) => {
    const fireValue = calculateStackFireValue(stack, isOpportunityFire);
    const unit = stack.units[0]; // Currently we only support one unit per stack
    const fireEffect = getFireEffect(unit.nationality, unit.unitClass, unit.formation);
    
    let baseExplanation = '';
    const modifiers: string[] = [];

    if (!fireEffect) {
      baseExplanation = 'No fire effect found';
    } else if (fireEffect === 'Printed') {
      baseExplanation = `Using printed value of ${unit.printedFireValue}`;
    } else if (fireEffect === 'NP') {
      baseExplanation = 'No fire permitted in this formation';
    } else {
      const multiplier = parseFloat(fireEffect.replace('x', ''));
      let effectiveIncrements = unit.printedIncrements;
      
      if (unit.formation === 'Line') {
        effectiveIncrements = Math.min(4, unit.printedIncrements);
        baseExplanation = `${effectiveIncrements}/${unit.printedIncrements} increments × ${multiplier} multiplier`;
      } else if (unit.formation === 'Skirmish') {
        effectiveIncrements = Math.min(3, unit.printedIncrements);
        baseExplanation = `${effectiveIncrements}/${unit.printedIncrements} increments × ${multiplier} multiplier`;
      } else if (unit.formation === 'Carre') {
        effectiveIncrements = Math.min(9, unit.printedIncrements);
        const artilleryContribution = unit.artilleryIncrements || 0;
        baseExplanation = `(${effectiveIncrements}/${unit.printedIncrements} increments × ${multiplier} + ${artilleryContribution} artillery) ÷ 3`;
      }
    }

    if (unit.printedIncrements === 1 && ['Column', 'General', 'Disorder'].includes(unit.formation)) {
      modifiers.push('single increment penalty');
    }

    if (isOpportunityFire) {
      modifiers.push('opportunity fire');
    }

    return (
      <div className="bg-gray-50 p-3 rounded mt-2 border border-gray-200">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h4 className="font-medium">{unit.nationality} {unit.unitClass}</h4>
            <p className="text-sm text-gray-600">{unit.formation} Formation</p>
          </div>
          <div className="text-right">
            <span className="text-lg font-semibold">{fireValue}</span>
            <p className="text-xs text-gray-500">Final Value</p>
          </div>
        </div>
        <FireValueExplanation 
          explanation={baseExplanation}
          modifiers={modifiers}
        />
      </div>
    );
  };

  const addAttackingStack = () => {
    const newStack = {
      ...DEFAULT_STACK,
      units: [{
        ...DEFAULT_UNIT,
        nationality: attackerNationality,
        unitClass: attackerNationality === 'French' ? FRENCH_UNIT_CLASSES[0] : PRUSSIAN_UNIT_CLASSES[0]
      }],
      isTargetOfDefender: false
    };
    setAttackingStacks([...attackingStacks, newStack]);
  };

  const removeAttackingStack = (index: number) => {
    setAttackingStacks(attackingStacks.filter((_, i) => i !== index));
  };

  const updateAttackingStack = (index: number, updatedStack: Stack) => {
    const newStacks = [...attackingStacks];
    newStacks[index] = updatedStack;
    setAttackingStacks(newStacks);
  };

  const handleStackTargetChange = (stackIndex: number, isTarget: boolean) => {
    setAttackingStacks(stacks => 
        stacks.map((stack, idx) => 
            idx === stackIndex ? { ...stack, isTargetOfDefender: isTarget } : stack
        )
    );
  };

  const calculateLossesForRoll = (roll: number) => {
    if (!combatResult) return null;
    return calculateLosses(combatResult, roll);
  };

  return (
    <div className="w-full mx-auto p-2 sm:p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Fire Combat Calculator</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1">
              <label className="block text-sm font-medium">Attacker Nationality</label>
              <select 
                value={attackerNationality}
                onChange={(e) => setAttackerNationality(e.target.value as Nationality)}
                className="w-full border rounded p-2"
              >
                {NATIONALITIES.map(nat => (
                  <option key={nat} value={nat}>{nat}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium">Defender Nationality</label>
              <select 
                value={defenderNationality}
                onChange={(e) => setDefenderNationality(e.target.value as Nationality)}
                className="w-full border rounded p-2"
              >
                {NATIONALITIES.map(nat => (
                  <option key={nat} value={nat}>{nat}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Attacking Stacks</h3>
            <div className="space-y-4">
              {attackingStacks.map((stack, index) => (
                <div key={index} className="border rounded p-2 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                    <h3 className="text-base font-medium">Stack {index + 1}</h3>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`targetOfDefender-${index}`}
                        checked={stack.isTargetOfDefender}
                        onChange={(e) => handleStackTargetChange(index, e.target.checked)}
                        className="w-4 h-4"
                      />
                      <label htmlFor={`targetOfDefender-${index}`} className="text-sm">Target of defender</label>
                    </div>
                    {attackingStacks.length > 1 && (
                      <button 
                        onClick={() => removeAttackingStack(index)}
                        className="sm:ml-auto text-red-500 hover:text-red-700 text-sm px-2 py-1 rounded border border-red-500 hover:border-red-700"
                      >
                        Remove Stack
                      </button>
                    )}
                  </div>
                  <StackEditor
                    stack={stack}
                    onChange={(updatedStack) => updateAttackingStack(index, updatedStack)}
                    nationality={attackerNationality}
                    isOpportunityFire={isOpportunityFire}
                  />
                  {renderFireValueBreakdown(stack)}
                </div>
              ))}
              <button 
                onClick={addAttackingStack}
                className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
              >
                Add Attacking Stack
              </button>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Target Stack</h3>
            <div className="border rounded p-2 sm:p-4">
              <StackEditor
                stack={targetStack}
                onChange={setTargetStack}
                nationality={defenderNationality}
                isOpportunityFire={false}
              />
              {renderFireValueBreakdown(targetStack)}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mt-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isOpportunityFire}
                onChange={(e) => setIsOpportunityFire(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">Opportunity Fire</span>
            </label>
            <button 
              onClick={calculateCombat}
              className="w-full sm:w-auto bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded"
            >
              Calculate Combat
            </button>
          </div>

          {combatResult && (
            <div className="mt-4 space-y-4">
              <div className="sticky top-0 z-10 bg-white border-b">
                <div className="p-3 sm:p-4 border rounded bg-white">
                  <h3 className="text-lg font-semibold mb-2">Combat Result</h3>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <p><span className="text-gray-600">Attack:</span> {combatResult.effectiveFireValue}</p>
                    <p><span className="text-gray-600">Defense:</span> {combatResult.effectiveFireDefense}</p>
                    <p><span className="text-gray-600">Odds:</span> {combatResult.odds}:1</p>
                    <p><span className="text-gray-600">DRM:</span> +{combatResult.targetDensityModifier}</p>
                    {combatResult.enfiladeModifier && (
                      <p className="col-span-full text-blue-600">Enfilade Attack</p>
                    )}
                  </div>
                </div>
              </div>

              {attackingStacks.some(s => s.isTargetOfDefender) && (
                <div className="p-3 sm:p-4 border rounded">
                  <h4 className="font-semibold mb-2">Defender's Return Fire:</h4>
                  <div className="space-y-4">
                    {attackingStacks.map((stack, idx) => {
                      if (!stack.isTargetOfDefender) return null;
                      const defenderResult = resolveFireCombat([targetStack], stack);
                      if (!defenderResult) return null;
                      return (
                        <div key={`defender-${idx}`} className="ml-2 p-2 bg-gray-50 rounded">
                          <div className="font-medium">vs Stack {idx + 1}</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
                            <div>Odds: {defenderResult.odds}:1</div>
                            <div>Fire Value: {defenderResult.effectiveFireValue}</div>
                            <div>Fire Defense: {defenderResult.effectiveFireDefense}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-3 sm:p-4 border rounded">
                <h3 className="text-lg font-semibold mb-4">Calculate Losses</h3>
                <div className="space-y-4">
                  <DiceRollTable 
                    odds={combatResult.odds} 
                    diceModifier={combatResult.diceModifier}
                  />
                  <div className="max-w-xs">
                    <NumberInput
                      label="Enter Die Roll (1-66)"
                      value={dieRoll}
                      onChange={(value) => setDieRoll(value)}
                      min={1}
                      max={66}
                    />
                  </div>
                  {dieRoll > 0 && (
                    <div className="bg-gray-50 p-3 rounded border">
                      <p className="text-sm text-gray-600 mb-1">
                        Die Roll: {dieRoll} 
                        {combatResult.diceModifier > 0 && (
                          <span>
                            {' '}(+{combatResult.diceModifier} = {dieRoll + combatResult.diceModifier})
                          </span>
                        )}
                      </p>
                      <p className="text-lg font-semibold">
                        Losses: {calculateLossesForRoll(dieRoll)} increment{calculateLossesForRoll(dieRoll) !== 1 ? 's' : ''}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

