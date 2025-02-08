import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Stack, Unit, Formation, Nationality, UnitType, FireCombatResult, FrenchUnitClass, PrussianUnitClass, Terrain, UnitFacing } from '@/types/combat';
import { resolveFireCombat } from '@/lib/fire-combat';
import { getFireEffect } from '@/data/ligny-fire-effects';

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
  increments: 4,
  printedFireValue: 8,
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

interface UnitEditorProps {
  unit: Unit;
  onChange: (updatedUnit: Unit) => void;
  nationality: Nationality;
}

function UnitEditor({ unit, onChange, nationality }: UnitEditorProps) {
  const unitClasses = nationality === 'French' ? FRENCH_UNIT_CLASSES : PRUSSIAN_UNIT_CLASSES;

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
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-sm font-medium">Unit Type</label>
          <select 
            value={unit.unitType}
            onChange={(e) => handleChange('unitType', e.target.value)}
            className="w-full border rounded p-1"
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
            className="w-full border rounded p-1"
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
            className="w-full border rounded p-1"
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
            className="w-full border rounded p-1"
          >
            {TERRAINS.map(terrain => (
              <option key={terrain} value={terrain}>{terrain.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Increments</label>
          <input 
            type="number"
            min="1"
            max="20"
            value={unit.increments}
            onChange={(e) => handleChange('increments', parseInt(e.target.value))}
            className="w-full border rounded p-1"
          />
        </div>
        {showPrintedFireValue && (
          <div>
            <label className="block text-sm font-medium">Printed Fire Value</label>
            <input 
              type="number"
              min="0"
              max="20"
              value={unit.printedFireValue}
              onChange={(e) => handleChange('printedFireValue', parseInt(e.target.value))}
              className="w-full border rounded p-1"
            />
          </div>
        )}
        {unit.formation === 'Carre' && (
          <div>
            <label className="block text-sm font-medium">Artillery Increments</label>
            <input 
              type="number"
              min="0"
              max="20"
              value={unit.artilleryIncrements || 0}
              onChange={(e) => handleChange('artilleryIncrements', parseInt(e.target.value))}
              className="w-full border rounded p-1"
            />
          </div>
        )}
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

function StackEditor({ stack, onChange, onRemove, showRemoveButton = false, nationality }: StackEditorProps) {
  const handleUnitChange = (index: number, updatedUnit: Unit) => {
    const newUnits = [...stack.units];
    newUnits[index] = updatedUnit;
    onChange({ ...stack, units: newUnits });
  };

  return (
    <div className="p-4 border rounded space-y-4">
      <div className="flex justify-between items-center mb-4">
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
        {showRemoveButton && onRemove && (
          <button 
            onClick={onRemove}
            className="bg-red-500 text-white px-2 py-1 rounded"
          >
            Remove Stack
          </button>
        )}
      </div>
      {stack.units.map((unit, index) => (
        <div key={index} className="border-t pt-4">
          <h4 className="font-medium mb-2">Unit {index + 1}</h4>
          <UnitEditor 
            unit={unit}
            onChange={(updatedUnit) => handleUnitChange(index, updatedUnit)}
            nationality={nationality}
          />
        </div>
      ))}
    </div>
  );
}

export function FireCombat() {
  const [attackingStacks, setAttackingStacks] = useState<Stack[]>([DEFAULT_STACK]);
  const [targetStack, setTargetStack] = useState<Stack>(DEFAULT_STACK);
  const [combatResult, setCombatResult] = useState<FireCombatResult | undefined>();
  const [isOpportunityFire, setIsOpportunityFire] = useState(false);
  const [attackerNationality, setAttackerNationality] = useState<Nationality>('French');
  const [defenderNationality, setDefenderNationality] = useState<Nationality>('Prussian');

  const calculateCombat = () => {
    const result = resolveFireCombat(attackingStacks, targetStack, isOpportunityFire);
    setCombatResult(result);
  };

  const addAttackingStack = () => {
    const newStack = {
      ...DEFAULT_STACK,
      units: [{
        ...DEFAULT_UNIT,
        nationality: attackerNationality,
        unitClass: attackerNationality === 'French' ? FRENCH_UNIT_CLASSES[0] : PRUSSIAN_UNIT_CLASSES[0]
      }]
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

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Fire Combat Calculator</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium">Attacker Nationality</label>
              <select 
                value={attackerNationality}
                onChange={(e) => setAttackerNationality(e.target.value as Nationality)}
                className="border rounded p-1"
              >
                {NATIONALITIES.map(nat => (
                  <option key={nat} value={nat}>{nat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Defender Nationality</label>
              <select 
                value={defenderNationality}
                onChange={(e) => setDefenderNationality(e.target.value as Nationality)}
                className="border rounded p-1"
              >
                {NATIONALITIES.map(nat => (
                  <option key={nat} value={nat}>{nat}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Attacking Stacks</h3>
            <div className="space-y-2">
              {attackingStacks.map((stack, index) => (
                <StackEditor
                  key={index}
                  stack={stack}
                  onChange={(updatedStack) => updateAttackingStack(index, updatedStack)}
                  onRemove={() => removeAttackingStack(index)}
                  showRemoveButton={attackingStacks.length > 1}
                  nationality={attackerNationality}
                />
              ))}
              <button 
                onClick={addAttackingStack}
                className="bg-blue-500 text-white px-4 py-2 rounded"
              >
                Add Attacking Stack
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">Target Stack</h3>
            <StackEditor
              stack={targetStack}
              onChange={setTargetStack}
              nationality={defenderNationality}
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isOpportunityFire}
                onChange={(e) => setIsOpportunityFire(e.target.checked)}
              />
              Opportunity Fire
            </label>
            <button 
              onClick={calculateCombat}
              className="bg-green-500 text-white px-4 py-2 rounded"
            >
              Calculate Combat
            </button>
          </div>

          {combatResult && (
            <div className="mt-4 p-4 border rounded">
              <h3 className="text-lg font-semibold mb-2">Combat Result</h3>
              <div className="space-y-2">
                <p>Total Fire Value: {combatResult.effectiveFireValue}</p>
                <p>Target Defense: {combatResult.effectiveFireDefense}</p>
                <p>Odds: {combatResult.odds}:1</p>
                <p>Target Density Modifier: +{combatResult.targetDensityModifier}</p>
                {combatResult.enfiladeModifier && (
                  <p>Enfilade Attack</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

