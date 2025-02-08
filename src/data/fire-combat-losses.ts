// Fire combat odds and loss ranges
const fireCombatTable = {
    0.33: [[65, 66, 1]],
    0.40: [[64, 66, 1]],
    0.50: [[62, 66, 1]],
    0.67: [[55, 66, 1]],
    1.00: [[51, 66, 1]],
    1.50: [[42, 66, 1]],
    2.00: [[33, 66, 1]],
    2.50: [[26, 63, 1], [64, 66, 2]],
    3.00: [[22, 55, 1], [56, 66, 2]],
    4.00: [[13, 53, 1], [54, 66, 2]],
    5.00: [[11, 44, 1], [45, 65, 2], [66, 66, 3]],
    6.00: [[11, 32, 1], [33, 61, 2], [62, 66, 3]],
    7.00: [[11, 22, 1], [23, 51, 2], [52, 66, 3]],
    8.00: [[11, 14, 1], [15, 44, 2], [45, 65, 3], [66, 66, 4]],
    9.00: [[11, 41, 2], [42, 62, 3], [63, 66, 4]],
    10.00: [[11, 25, 2], [26, 54, 3], [55, 64, 4], [65, 66, 5]]
};

// Find the closest odds ratio in the table
function findClosestOdds(ratio: number): keyof typeof fireCombatTable {
    const availableOdds = Object.keys(fireCombatTable).map(Number);
    const closest = availableOdds.reduce((prev, curr) => {
        return Math.abs(curr - ratio) < Math.abs(prev - ratio) ? curr : prev;
    });
    return closest as keyof typeof fireCombatTable;
}

// Calculate losses for a given odds ratio and die roll
export function calculateFireCombatLoss(ratio: number, dieRoll: number): number {
    // Find closest odds in table
    const tableOdds = findClosestOdds(ratio);
    const ranges = fireCombatTable[tableOdds];

    // Find matching range for die roll
    for (const [low, high, loss] of ranges) {
        if (dieRoll >= low && dieRoll <= high) {
            return loss;
        }
    }

    return 0; // No loss for die rolls not in any range
}
