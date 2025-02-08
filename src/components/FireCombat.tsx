import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const CombatantInputs = ({ side, data, setData, fireDefenseTable, fireEffectsTable }) => {
  const nationalities = data.fireEffectsTable ? Object.keys(data.fireEffectsTable) : [];
  const unitTypes = data.nationality && data.fireEffectsTable ? 
    Object.keys(data.fireEffectsTable[data.nationality] || {}) : [];
  const formations = data.unitType ? Object.keys(fireDefenseTable['Infantry'] || {}) : [];
  const terrainTypes = ['clear', 'sunken_rd', 'walled_farm', 'woods'];

  const handleNationalityChange = (e) => {
    const newNationality = e.target.value;
    setData({
      ...data,
      nationality: newNationality,
      unitType: Object.keys(data.fireEffectsTable[newNationality])[0] || ''
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="font-bold">{side}</h3>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Nationality</label>
        <select 
          className="w-full p-2 border rounded"
          value={data.nationality}
          onChange={handleNationalityChange}
        >
          {nationalities.map(nat => (
            <option key={nat} value={nat}>{nat}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Unit Type</label>
        <select 
          className="w-full p-2 border rounded"
          value={data.unitType}
          onChange={(e) => setData({...data, unitType: e.target.value})}
        >
          {unitTypes.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Formation</label>
        <select 
          className="w-full p-2 border rounded"
          value={data.formation}
          onChange={(e) => setData({...data, formation: e.target.value})}
        >
          {formations.map(formation => (
            <option key={formation} value={formation}>{formation}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Terrain</label>
        <select 
          className="w-full p-2 border rounded"
          value={data.terrain}
          onChange={(e) => setData({...data, terrain: e.target.value})}
        >
          {terrainTypes.map(terrain => (
            <option key={terrain} value={terrain}>{terrain.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Increments</label>
        <input
          type="number"
          className="w-full p-2 border rounded"
          value={data.increments}
          onChange={(e) => setData({...data, increments: parseInt(e.target.value) || 0})}
          min="0"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Printed Fire Value</label>
        <input
          type="number"
          className="w-full p-2 border rounded"
          value={data.printedValue}
          onChange={(e) => setData({...data, printedValue: parseInt(e.target.value) || 0})}
          min="0"
        />
      </div>
    </div>
  );
};

const FireCombat = () => {
  const [fireDefenseTable, setFireDefenseTable] = useState(null);
  const [fireEffectsTable, setFireEffectsTable] = useState(null);
  const [side1, setSide1] = useState({
    nationality: 'French',
    unitType: 'Ligne',
    formation: 'Column',
    terrain: 'clear',
    increments: 1,
    printedValue: 8,
    fireEffectsTable: null,
  });

  const [side2, setSide2] = useState({
    nationality: 'Prussian',
    unitType: 'Fusiliers',
    formation: 'Line',
    terrain: 'clear',
    increments: 1,
    printedValue: 8,
    fireEffectsTable: null,
  });

  useEffect(() => {
    const loadFireDefenseTable = async () => {
      const response = await window.fs.readFile('Fire Defense Table.md', { encoding: 'utf8' });
      const rows = response.split('\n').map(row => row.split(','));
      const header = rows[0];
      const data = rows.slice(1);
      
      const table = {};
      data.forEach(row => {
        if (!row[0]) return;
        
        const [unitType, formation, clear, sunken_rd, walled_farm, woods] = row;
        if (!table[unitType]) {
          table[unitType] = {};
        }
        
        table[unitType][formation] = {
          clear: parseInt(clear) || null,
          sunken_rd: parseInt(sunken_rd) || null,
          walled_farm: parseInt(walled_farm) || null,
          woods: parseInt(woods) || null
        };
      });
      
      setFireDefenseTable(table);
    };

    const loadFireEffectsTable = async () => {
      const effectsContent = await window.fs.readFile('Ligny Fire Effects Table.md', { encoding: 'utf8' });
      const effectsRows = effectsContent.split('\n').map(row => row.split(','));
      const effectsData = effectsRows.slice(1);
      
      const table = {};
      effectsData.forEach(row => {
        if (!row[0]) return;
        
        const [nationality, unitType, column, line, carre, general, skirmish] = row;
        if (!table[nationality]) {
          table[nationality] = {};
        }
        
        if (unitType) {
          table[nationality][unitType] = {
            Column: column === 'Printed' ? 'Printed' : parseFloat(column),
            Line: line === 'Printed' ? 'Printed' : parseFloat(line),
            Carre: carre === 'Printed' ? 'Printed' : parseFloat(carre),
            General: general === 'Printed' ? 'Printed' : parseFloat(general),
            Skirmish: skirmish === 'Printed' ? 'Printed' : parseFloat(skirmish)
          };
        }
      });
      
      setFireEffectsTable(table);
      setSide1(prev => ({...prev, fireEffectsTable: table}));
      setSide2(prev => ({...prev, fireEffectsTable: table}));
    };

    loadFireDefenseTable();
    loadFireEffectsTable();
  }, []);

  const calculateFireValue = (unit) => {
    if (!unit.fireEffectsTable) return 0;

    const unitEffects = unit.fireEffectsTable[unit.nationality]?.[unit.unitType];
    if (!unitEffects) return 0;

    let fireValue = 0;
    
    switch(unit.formation) {
      case 'Column':
      case 'General':
        fireValue = unit.printedValue;
        break;
      case 'Line':
        const lineMultiple = unitEffects['Line'] || 3;
        fireValue = Math.min(4, unit.increments) * lineMultiple;
        break;
      case 'Skirmish':
        const skirmishMultiple = unitEffects['Skirmish'] || 3;
        fireValue = Math.min(3, unit.increments) * skirmishMultiple;
        break;
      case 'Carre':
        const squareMultiple = unitEffects['Carre'] || 3;
        fireValue = (Math.min(9, unit.increments) * squareMultiple) / 3;
        if (unit.artillery) {
          fireValue += unit.artillery;
        }
        break;
      case 'Disorder':
        fireValue = unit.printedValue * 0.5;
        break;
      case 'Plus Grande Disorder':
      case 'Road Column':
        fireValue = 0;
        break;
    }

    if (unit.increments === 1 && ['Column', 'General', 'Disorder'].includes(unit.formation)) {
      fireValue *= 0.5;
    }
    
    return Math.floor(fireValue);
  };

  const getFireDefense = (unit) => {
    if (!fireDefenseTable) return 6;
    const defense = fireDefenseTable[unit.unitType]?.[unit.formation]?.[unit.terrain];
    return defense || 6;
  };

  const calculateOdds = (attacker, defender) => {
    const fireValue = calculateFireValue(attacker);
    const fireDefense = getFireDefense(defender);
    return fireValue / fireDefense;
  };

  const formatOdds = (ratio) => {
    if (ratio === 0) return "0:1";
    return ratio >= 1 ? `${ratio.toFixed(1)}:1` : `1:${(1/ratio).toFixed(1)}`;
  };

  if (!fireDefenseTable) return <div>Loading...</div>;

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Fire Combat Calculator</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-8">
          <CombatantInputs 
            side="Side 1" 
            data={side1} 
            setData={setSide1}
            fireDefenseTable={fireDefenseTable}
            fireEffectsTable={fireEffectsTable}
          />
          <CombatantInputs 
            side="Side 2" 
            data={side2} 
            setData={setSide2}
            fireDefenseTable={fireDefenseTable}
            fireEffectsTable={fireEffectsTable}
          />
        </div>

        <div className="mt-6 p-4 bg-gray-100 rounded grid grid-cols-2 gap-8">
          <div>
            <h4 className="font-bold">Side 1</h4>
            <p>Fire Value: {calculateFireValue(side1)}</p>
            <p>Fire Defense: {getFireDefense(side1)}</p>
            <p>Odds vs Side 2: {formatOdds(calculateOdds(side1, side2))}</p>
          </div>
          <div>
            <h4 className="font-bold">Side 2</h4>
            <p>Fire Value: {calculateFireValue(side2)}</p>
            <p>Fire Defense: {getFireDefense(side2)}</p>
            <p>Odds vs Side 1: {formatOdds(calculateOdds(side2, side1))}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default FireCombat;