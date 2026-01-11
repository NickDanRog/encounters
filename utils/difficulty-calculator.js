// D&D 5e Encounter Difficulty Calculator
// Based on Dungeon Master's Guide (DMG) page 82

// XP Thresholds per character level (DMG p.82)
const XP_THRESHOLDS = {
  1: { easy: 25, medium: 50, hard: 75, deadly: 100 },
  2: { easy: 50, medium: 100, hard: 150, deadly: 200 },
  3: { easy: 75, medium: 150, hard: 225, deadly: 400 },
  4: { easy: 125, medium: 250, hard: 375, deadly: 500 },
  5: { easy: 250, medium: 500, hard: 750, deadly: 1100 },
  6: { easy: 300, medium: 600, hard: 900, deadly: 1400 },
  7: { easy: 350, medium: 750, hard: 1100, deadly: 1700 },
  8: { easy: 450, medium: 900, hard: 1400, deadly: 2100 },
  9: { easy: 550, medium: 1100, hard: 1600, deadly: 2400 },
  10: { easy: 600, medium: 1200, hard: 1900, deadly: 2800 },
  11: { easy: 800, medium: 1600, hard: 2400, deadly: 3600 },
  12: { easy: 1000, medium: 2000, hard: 3000, deadly: 4500 },
  13: { easy: 1100, medium: 2200, hard: 3400, deadly: 5100 },
  14: { easy: 1250, medium: 2500, hard: 3800, deadly: 5700 },
  15: { easy: 1400, medium: 2800, hard: 4300, deadly: 6400 },
  16: { easy: 1600, medium: 3200, hard: 4800, deadly: 7200 },
  17: { easy: 2000, medium: 3900, hard: 5900, deadly: 8800 },
  18: { easy: 2100, medium: 4200, hard: 6300, deadly: 9500 },
  19: { easy: 2400, medium: 4900, hard: 7300, deadly: 10900 },
  20: { easy: 2800, medium: 5700, hard: 8500, deadly: 12700 }
};

// CR to XP conversion (DMG p.82)
const CR_TO_XP = {
  0: 10,
  0.125: 25,
  0.25: 50,
  0.5: 100,
  1: 200,
  2: 450,
  3: 700,
  4: 1100,
  5: 1800,
  6: 2300,
  7: 2900,
  8: 3900,
  9: 5000,
  10: 5900,
  11: 7200,
  12: 8400,
  13: 10000,
  14: 11500,
  15: 13000,
  16: 15000,
  17: 18000,
  18: 20000,
  19: 22000,
  20: 25000,
  21: 33000,
  22: 41000,
  23: 50000,
  24: 62000,
  25: 75000,
  26: 90000,
  27: 105000,
  28: 120000,
  29: 135000,
  30: 155000
};

// Encounter multipliers based on monster count (DMG p.82)
const ENCOUNTER_MULTIPLIERS = [
  { min: 1, max: 1, multiplier: 1 },
  { min: 2, max: 2, multiplier: 1.5 },
  { min: 3, max: 6, multiplier: 2 },
  { min: 7, max: 10, multiplier: 2.5 },
  { min: 11, max: 14, multiplier: 3 },
  { min: 15, max: Infinity, multiplier: 4 }
];

/**
 * Calculate total party XP thresholds
 * @param {number} partySize - Number of characters in party
 * @param {number} partyLevel - Average party level
 * @returns {object} Thresholds for easy, medium, hard, deadly
 */
function getTotalPartyThresholds(partySize, partyLevel) {
  const thresholds = XP_THRESHOLDS[partyLevel];
  return {
    easy: thresholds.easy * partySize,
    medium: thresholds.medium * partySize,
    hard: thresholds.hard * partySize,
    deadly: thresholds.deadly * partySize
  };
}

/**
 * Calculate total XP from monsters
 * @param {array} monsters - Array of monster objects with cr and count
 * @returns {number} Total XP value
 */
function calculateMonsterXP(monsters) {
  return monsters.reduce((total, monster) => {
    const xpPerMonster = CR_TO_XP[monster.cr] || 0;
    return total + (xpPerMonster * monster.count);
  }, 0);
}

/**
 * Get encounter multiplier based on number of monsters
 * @param {number} monsterCount - Total number of monsters
 * @returns {number} Multiplier value
 */
function getEncounterMultiplier(monsterCount) {
  const multiplierData = ENCOUNTER_MULTIPLIERS.find(m =>
    monsterCount >= m.min && monsterCount <= m.max
  );
  return multiplierData ? multiplierData.multiplier : 1;
}

/**
 * Determine difficulty tier based on adjusted XP
 * @param {number} adjustedXP - Adjusted encounter XP
 * @param {object} partyThresholds - Party XP thresholds
 * @returns {string} Difficulty tier (Easy/Medium/Hard/Deadly)
 */
function determineDifficultyTier(adjustedXP, partyThresholds) {
  if (adjustedXP < partyThresholds.easy) {
    return 'Trivial';
  } else if (adjustedXP < partyThresholds.medium) {
    return 'Easy';
  } else if (adjustedXP < partyThresholds.hard) {
    return 'Medium';
  } else if (adjustedXP < partyThresholds.deadly) {
    return 'Hard';
  } else {
    return 'Deadly';
  }
}

/**
 * Main function to calculate encounter difficulty
 * @param {array} monsters - Array of monster objects with name, cr, and count
 * @param {number} partySize - Number of characters in party
 * @param {number} partyLevel - Average party level
 * @returns {object} Difficulty calculation results
 */
function calculateEncounterDifficulty(monsters, partySize, partyLevel) {
  // Get party thresholds
  const partyThresholds = getTotalPartyThresholds(partySize, partyLevel);

  // Calculate base XP from monsters
  const totalXP = calculateMonsterXP(monsters);

  // Get total monster count
  const monsterCount = monsters.reduce((sum, monster) => sum + monster.count, 0);

  // Apply multiplier based on number of monsters
  const multiplier = getEncounterMultiplier(monsterCount);
  const adjustedXP = Math.floor(totalXP * multiplier);

  // Determine difficulty tier
  const tier = determineDifficultyTier(adjustedXP, partyThresholds);

  return {
    tier,
    totalXP,
    adjustedXP,
    partyThresholds,
    multiplier,
    monsterCount
  };
}
