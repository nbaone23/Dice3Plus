import {
  compareStandardResults,
  evaluateStandardValues,
  HAND_RANK_NAMES,
  RawEvalResult,
} from './evaluator';
import {
  DieItem,
  DieValue,
  EvaluatedHand,
  HandRank,
  LaneOutcome,
  TerrainId,
  TerrainMeta,
} from './types';

export const SPECIAL_TERRAIN_POOL: TerrainId[] = [
  'REVERSED_VALLEY',
  'THREE_IS_KING',
  'HEAVY_FORTRESS',
  'LIGHT_ALTAR',
  'SUM_SHOWDOWN',
  'ODD_ZONE',
  'EVEN_ZONE',
  'WILD_ONES',
];

export const TERRAIN_META: Record<TerrainId, TerrainMeta> = {
  NORMAL: {
    id: 'NORMAL',
    name: '標準戰場',
    shortRule: '正常牌型比大小',
    fullDescription: '依標準 8 級牌型與主牌點數決勝，不比散牌副牌。',
    icon: '⚔️',
    badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  REVERSED_VALLEY: {
    id: 'REVERSED_VALLEY',
    name: '顛倒谷',
    shortRule: '牌型與點數完全反轉（越細越贏）',
    fullDescription:
      '散牌最大、5 條最細；同牌型時點數或總和越細越贏（1-2-3-4-5 順子大於 2-3-4-5-6）。',
    icon: '🔄',
    badgeStyle: 'bg-purple-50 text-purple-800 border-purple-300',
  },
  THREE_IS_KING: {
    id: 'THREE_IS_KING',
    name: '三條為王',
    shortRule: '純「3 條」升級為全場最大（超越 5 條）',
    fullDescription:
      '純「3 條」直接成為最高級牌型（大於 5 條）！注意：若湊成葫蘆（3+2）仍算葫蘆，反而比純 3 條細。',
    icon: '👑',
    badgeStyle: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  HEAVY_FORTRESS: {
    id: 'HEAVY_FORTRESS',
    name: '重裝堡壘',
    shortRule: '5 粒總和 ≥ 23 直接勝出（同達標比總和大）',
    fullDescription:
      '滿 5 粒骰點數總和 ≥ 23 無視牌型直接勝出；雙方皆 ≥ 23 則總和大者贏；皆未達 23 則退回比正常牌型。',
    icon: '🛡️',
    badgeStyle: 'bg-orange-50 text-orange-900 border-orange-300',
  },
  LIGHT_ALTAR: {
    id: 'LIGHT_ALTAR',
    name: '輕羽祭壇',
    shortRule: '5 粒總和 ≤ 12 直接勝出（同達標比總和細）',
    fullDescription:
      '滿 5 粒骰點數總和 ≤ 12 無視牌型直接勝出；雙方皆 ≤ 12 則總和較細者贏；皆未達標則退回比正常牌型。',
    icon: '🍃',
    badgeStyle: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  SUM_SHOWDOWN: {
    id: 'SUM_SHOWDOWN',
    name: '總和對決',
    shortRule: '無視牌型，純比總點數大者勝',
    fullDescription: '完全無視任何對子或順子牌型，純粹比較 5 粒骰點數總和，大者獲勝。',
    icon: '⚖️',
    badgeStyle: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  ODD_ZONE: {
    id: 'ODD_ZONE',
    name: '單數特區',
    shortRule: '雙數骰 (2,4,6) 失效，僅計單數骰',
    fullDescription:
      '所有雙數骰（2, 4, 6）變灰失效並排除計算，僅以剩餘單數骰計算牌型；0 粒有效骰為「無效牌型」。',
    icon: '1️⃣',
    badgeStyle: 'bg-rose-50 text-rose-900 border-rose-300',
  },
  EVEN_ZONE: {
    id: 'EVEN_ZONE',
    name: '雙數特區',
    shortRule: '單數骰 (1,3,5) 失效，僅計雙數骰',
    fullDescription:
      '所有單數骰（1, 3, 5）變灰失效並排除計算，僅以剩餘雙數骰計算牌型；0 粒有效骰為「無效牌型」。',
    icon: '2️⃣',
    badgeStyle: 'bg-indigo-50 text-indigo-900 border-indigo-300',
  },
  WILD_ONES: {
    id: 'WILD_ONES',
    name: '一生萬物',
    shortRule: '所有「1」點均為萬能百搭骰（自動變最強牌）',
    fullDescription:
      '場上每一粒點數為 1 的骰子（含公共骰與私人骰）皆視為萬能百搭，可各自化身為 1–6 任意點數組成最強牌型！',
    icon: '✨',
    badgeStyle: 'bg-yellow-50 text-yellow-900 border-yellow-400',
  },
};

const ALL_FACES: DieValue[] = [1, 2, 3, 4, 5, 6];

/**
 * Exhaustively resolves all `1` dice as independent wildcards (1..6)
 * to maximize standard hand strength.
 */
function evaluateWildOnes(dice: DieItem[]): {
  raw: RawEvalResult;
  resolutions: Record<string, DieValue>;
} {
  const wildIndices: number[] = [];
  const baseValues: DieValue[] = dice.map((d, idx) => {
    if (d.value === 1) {
      wildIndices.push(idx);
    }
    return d.value;
  });

  if (wildIndices.length === 0) {
    return {
      raw: evaluateStandardValues(baseValues),
      resolutions: {},
    };
  }

  let bestRaw: RawEvalResult | null = null;
  let bestAssignment: DieValue[] = [];
  const currentAssignment: DieValue[] = new Array(wildIndices.length).fill(1);

  const dfs = (pos: number) => {
    if (pos === wildIndices.length) {
      const candidateValues = [...baseValues];
      for (let i = 0; i < wildIndices.length; i++) {
        candidateValues[wildIndices[i]] = currentAssignment[i];
      }
      const candRaw = evaluateStandardValues(candidateValues);
      if (!bestRaw) {
        bestRaw = candRaw;
        bestAssignment = [...currentAssignment];
      } else {
        const cmp = compareStandardResults(candRaw, bestRaw);
        if (
          cmp > 0 ||
          (cmp === 0 && candRaw.validDiceSum > bestRaw.validDiceSum)
        ) {
          bestRaw = candRaw;
          bestAssignment = [...currentAssignment];
        }
      }
      return;
    }

    for (const face of ALL_FACES) {
      currentAssignment[pos] = face;
      dfs(pos + 1);
    }
  };

  dfs(0);

  const resolutions: Record<string, DieValue> = {};
  for (let i = 0; i < wildIndices.length; i++) {
    const die = dice[wildIndices[i]];
    resolutions[die.id] = bestAssignment[i];
  }

  return {
    raw: bestRaw!,
    resolutions,
  };
}

function computeTerrainDisplay(
  raw: RawEvalResult,
  rawDiceSum: number,
  totalDiceCount: number,
  effectiveTerrain: TerrainId
): {
  effectiveStars: number;
  terrainHint?: string;
  thresholdTriggered: boolean;
} {
  const baseStars = raw.rank; // 0..8

  switch (effectiveTerrain) {
    case 'REVERSED_VALLEY': {
      // Invert star feeling for kids: 1-star High Card becomes 8-star Reversed Power!
      const invertedStars = raw.rank === HandRank.INVALID ? 0 : 9 - raw.rank;
      return {
        effectiveStars: invertedStars,
        terrainHint: `🔄 顛倒戰力（越細越強）`,
        thresholdTriggered: false,
      };
    }

    case 'THREE_IS_KING': {
      if (raw.rank === HandRank.THREE_OF_A_KIND) {
        return {
          effectiveStars: 8,
          terrainHint: '👑 三條為王！全場最高級',
          thresholdTriggered: true,
        };
      }
      if (raw.rank === HandRank.FULL_HOUSE) {
        return {
          effectiveStars: 6,
          terrainHint: '⚠️ 葫蘆不算純 3 條',
          thresholdTriggered: false,
        };
      }
      return {
        effectiveStars: baseStars,
        terrainHint: undefined,
        thresholdTriggered: false,
      };
    }

    case 'HEAVY_FORTRESS': {
      if (totalDiceCount >= 5 && rawDiceSum >= 23) {
        return {
          effectiveStars: 8,
          terrainHint: `🛡️ 總和 ${rawDiceSum} ≥ 23 直勝達標！`,
          thresholdTriggered: true,
        };
      }
      return {
        effectiveStars: baseStars,
        terrainHint:
          totalDiceCount < 5
            ? `目前總和 ${rawDiceSum}（滿 5 粒 ≥ 23 直勝）`
            : `總和 ${rawDiceSum} 未達 23（比正常牌型）`,
        thresholdTriggered: false,
      };
    }

    case 'LIGHT_ALTAR': {
      if (totalDiceCount >= 5 && rawDiceSum <= 12) {
        return {
          effectiveStars: 8,
          terrainHint: `🍃 總和 ${rawDiceSum} ≤ 12 直勝達標！`,
          thresholdTriggered: true,
        };
      }
      return {
        effectiveStars: baseStars,
        terrainHint:
          totalDiceCount < 5
            ? `目前總和 ${rawDiceSum}（滿 5 粒 ≤ 12 直勝）`
            : `總和 ${rawDiceSum} 高於 12（比正常牌型）`,
        thresholdTriggered: false,
      };
    }

    case 'SUM_SHOWDOWN': {
      // Scale sum roughly to 1..8 stars for kid intuition (5..30)
      const scaledStars = Math.max(
        1,
        Math.min(8, Math.round((rawDiceSum / Math.max(1, totalDiceCount * 6)) * 8))
      );
      return {
        effectiveStars: scaledStars,
        terrainHint: `⚖️ 總點數：${rawDiceSum} 點`,
        thresholdTriggered: true,
      };
    }

    case 'ODD_ZONE':
    case 'EVEN_ZONE': {
      return {
        effectiveStars: baseStars,
        terrainHint:
          raw.rank === HandRank.INVALID
            ? '⚠️ 目前 0 粒有效骰（無效牌型）'
            : undefined,
        thresholdTriggered: false,
      };
    }

    case 'WILD_ONES': {
      return {
        effectiveStars: baseStars,
        terrainHint: undefined,
        thresholdTriggered: false,
      };
    }

    default:
      return {
        effectiveStars: baseStars,
        terrainHint: undefined,
        thresholdTriggered: false,
      };
  }
}

/**
 * Evaluates 2..5 dice on a lane according to the lane's effective terrain.
 * Note: For unrevealed mystery terrain during R1 preview, pass `'NORMAL'` as effectiveTerrain.
 */
export function evaluateHandForTerrain(
  dice: DieItem[],
  effectiveTerrain: TerrainId
): EvaluatedHand {
  const rawDiceSum = dice.reduce((acc, d) => acc + d.value, 0);
  const totalDiceCount = dice.length;

  let validDice: DieItem[] = dice;
  let invalidDice: DieItem[] = [];

  if (effectiveTerrain === 'ODD_ZONE') {
    validDice = dice.filter((d) => d.value % 2 === 1);
    invalidDice = dice.filter((d) => d.value % 2 === 0);
  } else if (effectiveTerrain === 'EVEN_ZONE') {
    validDice = dice.filter((d) => d.value % 2 === 0);
    invalidDice = dice.filter((d) => d.value % 2 === 1);
  }

  let raw: RawEvalResult;
  let wildResolutions: Record<string, DieValue> = {};

  if (effectiveTerrain === 'WILD_ONES') {
    const wildEval = evaluateWildOnes(validDice);
    raw = wildEval.raw;
    wildResolutions = wildEval.resolutions;
  } else {
    raw = evaluateStandardValues(validDice.map((d) => d.value));
  }

  const display = computeTerrainDisplay(
    raw,
    rawDiceSum,
    totalDiceCount,
    effectiveTerrain
  );

  return {
    rank: raw.rank,
    baseStars: raw.rank,
    effectiveStars: display.effectiveStars,
    rankName:
      effectiveTerrain === 'SUM_SHOWDOWN'
        ? `總和 ${rawDiceSum} 點`
        : HAND_RANK_NAMES[raw.rank],
    detailLabel:
      effectiveTerrain === 'SUM_SHOWDOWN'
        ? `總點數 ${rawDiceSum} 點`
        : raw.detailLabel,
    primaryValue: raw.primaryValue,
    secondaryValue: raw.secondaryValue,
    validDiceSum: raw.validDiceSum,
    rawDiceSum,
    totalDiceCount,
    validDieIds: validDice.map((d) => d.id),
    invalidDieIds: invalidDice.map((d) => d.id),
    wildResolutions,
    chosenDieIds: dice.map((d) => d.id),
    droppedDieIds: [],
    terrainHint: display.terrainHint,
    thresholdTriggered: display.thresholdTriggered,
  };
}

/**
 * Compares two evaluated 5-dice hands under a specific terrain's rules.
 * Returns > 0 if handA wins, < 0 if handB wins, 0 if tie.
 * Guaranteed transitive total preorder for all 8 terrains + NORMAL.
 */
export function compareHandsForTerrain(
  a: EvaluatedHand,
  b: EvaluatedHand,
  terrain: TerrainId
): number {
  switch (terrain) {
    case 'NORMAL':
    case 'ODD_ZONE':
    case 'EVEN_ZONE':
    case 'WILD_ONES':
      return compareStandardResults(a, b);

    case 'SUM_SHOWDOWN':
      return a.rawDiceSum - b.rawDiceSum;

    case 'REVERSED_VALLEY': {
      // Invalid (if ever present) still loses to valid; among valid hands, reverse everything
      if (a.rank === HandRank.INVALID || b.rank === HandRank.INVALID) {
        return a.rank - b.rank;
      }
      if (a.rank !== b.rank) {
        return b.rank - a.rank; // Smaller rank wins (HIGH_CARD > ... > FIVE_OF_A_KIND)
      }
      if (a.primaryValue !== b.primaryValue) {
        return b.primaryValue - a.primaryValue; // Smaller primary wins (1-5 > 2-6)
      }
      if (a.secondaryValue !== b.secondaryValue) {
        return b.secondaryValue - a.secondaryValue; // Smaller low pair wins
      }
      return 0;
    }

    case 'THREE_IS_KING': {
      const weightA = a.rank === HandRank.THREE_OF_A_KIND ? 9 : a.rank;
      const weightB = b.rank === HandRank.THREE_OF_A_KIND ? 9 : b.rank;
      if (weightA !== weightB) {
        return weightA - weightB;
      }
      if (a.primaryValue !== b.primaryValue) {
        return a.primaryValue - b.primaryValue;
      }
      return a.secondaryValue - b.secondaryValue;
    }

    case 'HEAVY_FORTRESS': {
      const aMet = a.totalDiceCount >= 5 && a.rawDiceSum >= 23;
      const bMet = b.totalDiceCount >= 5 && b.rawDiceSum >= 23;
      if (aMet && bMet) {
        return a.rawDiceSum - b.rawDiceSum; // Both >= 23: higher sum wins
      }
      if (aMet !== bMet) {
        return aMet ? 1 : -1;
      }
      return compareStandardResults(a, b);
    }

    case 'LIGHT_ALTAR': {
      const aMet = a.totalDiceCount >= 5 && a.rawDiceSum <= 12;
      const bMet = b.totalDiceCount >= 5 && b.rawDiceSum <= 12;
      if (aMet && bMet) {
        return b.rawDiceSum - a.rawDiceSum; // Both <= 12: smaller sum wins
      }
      if (aMet !== bMet) {
        return aMet ? 1 : -1;
      }
      return compareStandardResults(a, b);
    }
  }
}

/**
 * Evaluates either 5 dice directly, or in Sudden Death (6 dice),
 * enumerates all C(6, 5) = 6 combinations and returns the strongest 5-dice hand
 * according to THAT terrain's comparator, recording which 5 dice were chosen and which 1 was dropped.
 */
export function evaluateBestHandForLane(
  dice: DieItem[],
  effectiveTerrain: TerrainId
): EvaluatedHand {
  if (dice.length <= 5) {
    return evaluateHandForTerrain(dice, effectiveTerrain);
  }

  // Sudden Death: dice.length === 6 -> enumerate all 6 subsets of size 5
  let bestHand: EvaluatedHand | null = null;

  for (let dropIdx = 0; dropIdx < dice.length; dropIdx++) {
    const fiveSubset = dice.filter((_, idx) => idx !== dropIdx);
    const droppedDie = dice[dropIdx];
    const candidate = evaluateHandForTerrain(fiveSubset, effectiveTerrain);
    candidate.chosenDieIds = fiveSubset.map((d) => d.id);
    candidate.droppedDieIds = [droppedDie.id];

    if (!bestHand) {
      bestHand = candidate;
    } else {
      const cmp = compareHandsForTerrain(candidate, bestHand, effectiveTerrain);
      if (cmp > 0) {
        bestHand = candidate;
      }
    }
  }

  return bestHand!;
}

/**
 * Resolves the winner of a lane given P1's dice and P2's dice (5 or 6 dice each).
 */
export function resolveLaneOutcome(
  p1Dice: DieItem[],
  p2Dice: DieItem[],
  terrain: TerrainId
): {
  outcome: LaneOutcome;
  p1Eval: EvaluatedHand;
  p2Eval: EvaluatedHand;
} {
  const p1Eval = evaluateBestHandForLane(p1Dice, terrain);
  const p2Eval = evaluateBestHandForLane(p2Dice, terrain);
  const cmp = compareHandsForTerrain(p1Eval, p2Eval, terrain);

  return {
    outcome: cmp > 0 ? 'P1_WIN' : cmp < 0 ? 'P2_WIN' : 'TIE',
    p1Eval,
    p2Eval,
  };
}
