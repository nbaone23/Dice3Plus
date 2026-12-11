import { DieItem, DieValue, EvaluatedHand, HandRank } from './types';

export const HAND_RANK_NAMES: Record<HandRank, string> = {
  [HandRank.INVALID]: '無效牌型',
  [HandRank.HIGH_CARD]: '散牌',
  [HandRank.ONE_PAIR]: '1 對',
  [HandRank.TWO_PAIR]: '2 對',
  [HandRank.THREE_OF_A_KIND]: '3 條',
  [HandRank.STRAIGHT]: '順子',
  [HandRank.FULL_HOUSE]: '葫蘆',
  [HandRank.FOUR_OF_A_KIND]: '4 條',
  [HandRank.FIVE_OF_A_KIND]: '5 條',
};

export interface RawEvalResult {
  rank: HandRank;
  primaryValue: number;
  secondaryValue: number;
  validDiceSum: number;
  detailLabel: string;
}

/**
 * Evaluates 0..5 valid dice values under Dice Trio's strict no-kicker rules.
 * Supports partial dice counts (2..4 dice) for instant live preview.
 */
export function evaluateStandardValues(values: DieValue[]): RawEvalResult {
  const n = values.length;
  if (n === 0) {
    return {
      rank: HandRank.INVALID,
      primaryValue: 0,
      secondaryValue: 0,
      validDiceSum: 0,
      detailLabel: '無有效骰',
    };
  }

  const freq = new Map<DieValue, number>();
  let sum = 0;
  for (const v of values) {
    sum += v;
    freq.set(v, (freq.get(v) ?? 0) + 1);
  }

  const groups = Array.from(freq.entries())
    .map(([face, count]) => ({ face, count }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : b.face - a.face));

  const top = groups[0];
  const second = groups[1];

  // 1. 5 條 (Five of a Kind)
  if (top.count >= 5) {
    return {
      rank: HandRank.FIVE_OF_A_KIND,
      primaryValue: top.face,
      secondaryValue: 0,
      validDiceSum: sum,
      detailLabel: `5 條 (${top.face}點)`,
    };
  }

  // 2. 4 條 (Four of a Kind - ignores 5th die)
  if (top.count === 4) {
    return {
      rank: HandRank.FOUR_OF_A_KIND,
      primaryValue: top.face,
      secondaryValue: 0,
      validDiceSum: sum,
      detailLabel: `4 條 (${top.face}點)`,
    };
  }

  // 3. 葫蘆 (Full House 3+2 - only compares the trio, ignores the pair!)
  if (top.count === 3 && second && second.count === 2) {
    return {
      rank: HandRank.FULL_HOUSE,
      primaryValue: top.face,
      secondaryValue: 0,
      validDiceSum: sum,
      detailLabel: `葫蘆 (${top.face}帶對)`,
    };
  }

  // 4. 順子 (Straight - requires 5 distinct consecutive dice: 1-5 or 2-6)
  if (n === 5 && groups.length === 5) {
    const sortedAsc = [...values].sort((a, b) => a - b);
    if (sortedAsc[4] - sortedAsc[0] === 4) {
      const high = sortedAsc[4];
      return {
        rank: HandRank.STRAIGHT,
        primaryValue: high,
        secondaryValue: 0,
        validDiceSum: sum,
        detailLabel: high === 6 ? '順子 (2-6)' : '順子 (1-5)',
      };
    }
  }

  // 5. 3 條 (Three of a Kind - ignores kickers)
  if (top.count === 3) {
    return {
      rank: HandRank.THREE_OF_A_KIND,
      primaryValue: top.face,
      secondaryValue: 0,
      validDiceSum: sum,
      detailLabel: `3 條 (${top.face}點)`,
    };
  }

  // 6. 2 對 (Two Pair - high pair then low pair, ignores 5th die)
  if (top.count === 2 && second && second.count === 2) {
    return {
      rank: HandRank.TWO_PAIR,
      primaryValue: top.face,
      secondaryValue: second.face,
      validDiceSum: sum,
      detailLabel: `2 對 (${top.face}與${second.face})`,
    };
  }

  // 7. 1 對 (One Pair - ignores kickers)
  if (top.count === 2) {
    return {
      rank: HandRank.ONE_PAIR,
      primaryValue: top.face,
      secondaryValue: 0,
      validDiceSum: sum,
      detailLabel: `1 對 (${top.face}點)`,
    };
  }

  // 8. 散牌 (High Card - compares total sum of valid dice)
  return {
    rank: HandRank.HIGH_CARD,
    primaryValue: sum,
    secondaryValue: 0,
    validDiceSum: sum,
    detailLabel: `散牌 (${sum}點)`,
  };
}

/**
 * Compares two evaluated hands under standard normal rules.
 * Returns > 0 if A > B, < 0 if A < B, 0 if Tie.
 */
export function compareStandardResults(
  a: Pick<EvaluatedHand, 'rank' | 'primaryValue' | 'secondaryValue'>,
  b: Pick<EvaluatedHand, 'rank' | 'primaryValue' | 'secondaryValue'>
): number {
  if (a.rank !== b.rank) {
    return a.rank - b.rank;
  }
  if (a.primaryValue !== b.primaryValue) {
    return a.primaryValue - b.primaryValue;
  }
  if (a.secondaryValue !== b.secondaryValue) {
    return a.secondaryValue - b.secondaryValue;
  }
  return 0;
}
