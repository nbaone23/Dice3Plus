import { describe, expect, it } from 'vitest';
import {
  evaluateBestHandForLane,
  evaluateHandForTerrain,
  resolveLaneOutcome,
} from '../terrains';
import { DieItem, DieValue, HandRank } from '../types';

function makeDice(...vals: DieValue[]): DieItem[] {
  return vals.map((v, i) => ({ id: `d-${i}`, value: v, locked: true }));
}

describe('terrains - 8 款特殊地形與加時賽 6 選 5 規則驗證', () => {
  it('1. 顛倒谷：牌型與點數全面反轉，且 1-2-3-4-5 順子 > 2-3-4-5-6', () => {
    // 散牌 16 點 > 5 條 6
    const highCard16 = makeDice(1, 2, 3, 4, 6);
    const fiveSixes = makeDice(6, 6, 6, 6, 6);
    expect(
      resolveLaneOutcome(highCard16, fiveSixes, 'REVERSED_VALLEY').outcome
    ).toBe('P1_WIN');

    // 同為順子：1-2-3-4-5 > 2-3-4-5-6
    const lowStraight = makeDice(1, 2, 3, 4, 5);
    const highStraight = makeDice(2, 3, 4, 5, 6);
    expect(
      resolveLaneOutcome(lowStraight, highStraight, 'REVERSED_VALLEY').outcome
    ).toBe('P1_WIN');

    // 同為散牌：16 點 > 19 點
    const highCard19 = makeDice(1, 3, 4, 5, 6);
    expect(
      resolveLaneOutcome(highCard16, highCard19, 'REVERSED_VALLEY').outcome
    ).toBe('P1_WIN');
  });

  it('2. 三條為王：純 3 條 > 5 條 > 葫蘆，且加時賽 6 選 5 會自動踢走對子保留純 3 條', () => {
    const pureThree = makeDice(2, 2, 2, 4, 6);
    const fiveSixes = makeDice(6, 6, 6, 6, 6);
    const fullHouse = makeDice(6, 6, 6, 5, 5);

    expect(
      resolveLaneOutcome(pureThree, fiveSixes, 'THREE_IS_KING').outcome
    ).toBe('P1_WIN');
    expect(
      resolveLaneOutcome(fiveSixes, fullHouse, 'THREE_IS_KING').outcome
    ).toBe('P1_WIN');

    // 加時賽 6 粒 [4, 4, 4, 2, 2, 5] 在三條為王應主動丟棄其中一粒 2，組成純 3 條 [4,4,4,2,5]！
    const sixDice = makeDice(4, 4, 4, 2, 2, 5);
    const bestOfSix = evaluateBestHandForLane(sixDice, 'THREE_IS_KING');
    expect(bestOfSix.rank).toBe(HandRank.THREE_OF_A_KIND);
  });

  it('3. 重裝堡壘：總和 >= 23 無視牌型直勝；皆 >= 23 比總和大；皆未達退回比正常牌型', () => {
    const sum24TwoPair = makeDice(6, 6, 5, 4, 3); // 總和 24 (1 對 6)
    const sum20FiveFours = makeDice(4, 4, 4, 4, 4); // 總和 20 (5 條 4)
    expect(
      resolveLaneOutcome(sum24TwoPair, sum20FiveFours, 'HEAVY_FORTRESS').outcome
    ).toBe('P1_WIN');

    // 雙方皆 >= 23：25 (散/兩對) 贏 24 (4 條 5 + 4)
    const sum25 = makeDice(6, 6, 5, 5, 3); // 25
    const sum24FourFives = makeDice(5, 5, 5, 5, 4); // 24
    expect(
      resolveLaneOutcome(sum25, sum24FourFives, 'HEAVY_FORTRESS').outcome
    ).toBe('P1_WIN');

    // 雙方皆 < 23：退回正常牌型 (5 條 3 總和 15 > 2 對 總和 22)
    const sum15FiveThrees = makeDice(3, 3, 3, 3, 3);
    const sum22TwoPair = makeDice(6, 6, 4, 4, 2);
    expect(
      resolveLaneOutcome(sum15FiveThrees, sum22TwoPair, 'HEAVY_FORTRESS').outcome
    ).toBe('P1_WIN');
  });

  it('4. 輕羽祭壇：總和 <= 12 無視牌型直勝；皆 <= 12 越細越贏；皆 > 12 退回正常牌型', () => {
    const sum11OnePair = makeDice(1, 1, 2, 3, 4); // 總和 11
    const sum25FourFives = makeDice(5, 5, 5, 5, 5); // 總和 25
    expect(
      resolveLaneOutcome(sum11OnePair, sum25FourFives, 'LIGHT_ALTAR').outcome
    ).toBe('P1_WIN');

    // 雙方皆 <= 12：總和 9 贏 總和 10 (即使 10 是 5 條 2)
    const sum9 = makeDice(1, 1, 2, 2, 3); // 9
    const sum10FiveTwos = makeDice(2, 2, 2, 2, 2); // 10
    expect(
      resolveLaneOutcome(sum9, sum10FiveTwos, 'LIGHT_ALTAR').outcome
    ).toBe('P1_WIN');
  });

  it('5. 總和對決：無視牌型純比總和', () => {
    const sum21OnePair = makeDice(6, 5, 4, 3, 3); // 21
    const sum15FiveThrees = makeDice(3, 3, 3, 3, 3); // 15
    expect(
      resolveLaneOutcome(sum21OnePair, sum15FiveThrees, 'SUM_SHOWDOWN').outcome
    ).toBe('P1_WIN');
  });

  it('6 & 7. 單數特區與雙數特區：過濾失效骰、不足 5 粒無順子、0 粒有效骰防呆', () => {
    // 單數特區：全雙數 -> 無效牌型，輸給只有 1 粒單數 1 的一方
    const allEvens = makeDice(6, 6, 6, 6, 6);
    const singleOdd = makeDice(1, 2, 4, 6, 6);
    const res = resolveLaneOutcome(singleOdd, allEvens, 'ODD_ZONE');
    expect(res.p2Eval.rank).toBe(HandRank.INVALID);
    expect(res.p1Eval.rank).toBe(HandRank.HIGH_CARD);
    expect(res.outcome).toBe('P1_WIN');

    // 雙方皆 0 粒有效骰 -> 平手不崩潰
    const allEvens2 = makeDice(2, 2, 4, 4, 6);
    expect(resolveLaneOutcome(allEvens, allEvens2, 'ODD_ZONE').outcome).toBe(
      'TIE'
    );

    // 雙數特區：過濾單數 [1,3,5]，僅剩 [4,4] -> 1 對 4
    const evenEval = evaluateHandForTerrain(
      makeDice(1, 3, 5, 4, 4),
      'EVEN_ZONE'
    );
    expect(evenEval.rank).toBe(HandRank.ONE_PAIR);
    expect(evenEval.primaryValue).toBe(4);
    expect(evenEval.invalidDieIds.length).toBe(3);
  });

  it('8. 一生萬物：多個 1 獨立百搭窮舉最強牌型（含高順子與加時賽 6 選 5）', () => {
    // [1, 1, 5, 5, 5] -> 5 條 5
    const fiveFives = evaluateHandForTerrain(
      makeDice(1, 1, 5, 5, 5),
      'WILD_ONES'
    );
    expect(fiveFives.rank).toBe(HandRank.FIVE_OF_A_KIND);
    expect(fiveFives.primaryValue).toBe(5);

    // [1, 2, 3, 4, 5] -> 1 自動化身 6 組成高順子 2-3-4-5-6 (primaryValue = 6)
    const highStraight = evaluateHandForTerrain(
      makeDice(1, 2, 3, 4, 5),
      'WILD_ONES'
    );
    expect(highStraight.rank).toBe(HandRank.STRAIGHT);
    expect(highStraight.primaryValue).toBe(6);

    // 非貪婪百搭測試：[1, 1, 2, 4, 6] 應化身 3 與 5 組成順子 (5星)，而非貪婪變 3 條 6 (4星)！
    const nonGreedyStraight = evaluateHandForTerrain(
      makeDice(1, 1, 2, 4, 6),
      'WILD_ONES'
    );
    expect(nonGreedyStraight.rank).toBe(HandRank.STRAIGHT);
    expect(nonGreedyStraight.primaryValue).toBe(6);

    // 加時賽 6 選 5 + 一生萬物：[1, 1, 2, 3, 6, 6] -> 捨棄 2 或 3，組成 4 條 6！
    const sdWild = evaluateBestHandForLane(
      makeDice(1, 1, 2, 3, 6, 6),
      'WILD_ONES'
    );
    expect(sdWild.rank).toBe(HandRank.FOUR_OF_A_KIND);
    expect(sdWild.primaryValue).toBe(6);
    expect(sdWild.chosenDieIds.length).toBe(5);
    expect(sdWild.droppedDieIds.length).toBe(1);
  });
});
