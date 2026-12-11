import { describe, expect, it } from 'vitest';
import { compareStandardResults, evaluateStandardValues } from '../evaluator';
import { DieValue, HandRank } from '../types';

function evalVals(...vals: DieValue[]) {
  return evaluateStandardValues(vals);
}

describe('evaluator - 8 級牌型排序與精簡無副牌比點', () => {
  it('嚴格驗證 8 種牌型由大至小排序', () => {
    const hands = [
      evalVals(2, 2, 2, 2, 2), // 5 條 (最小的 5 條)
      evalVals(6, 6, 6, 6, 5), // 4 條
      evalVals(6, 6, 6, 5, 5), // 葫蘆
      evalVals(2, 3, 4, 5, 6), // 高順子
      evalVals(1, 2, 3, 4, 5), // 低順子
      evalVals(6, 6, 6, 4, 2), // 3 條
      evalVals(6, 6, 5, 5, 4), // 2 對
      evalVals(6, 6, 5, 4, 3), // 1 對
      evalVals(1, 3, 4, 5, 6), // 散牌 (19點)
      evalVals(1, 2, 3, 4, 6), // 散牌 (16點)
    ];

    expect(hands[0].rank).toBe(HandRank.FIVE_OF_A_KIND);
    expect(hands[1].rank).toBe(HandRank.FOUR_OF_A_KIND);
    expect(hands[2].rank).toBe(HandRank.FULL_HOUSE);
    expect(hands[3].rank).toBe(HandRank.STRAIGHT);
    expect(hands[4].rank).toBe(HandRank.STRAIGHT);
    expect(hands[5].rank).toBe(HandRank.THREE_OF_A_KIND);
    expect(hands[6].rank).toBe(HandRank.TWO_PAIR);
    expect(hands[7].rank).toBe(HandRank.ONE_PAIR);
    expect(hands[8].rank).toBe(HandRank.HIGH_CARD);

    for (let i = 0; i < hands.length - 1; i++) {
      expect(compareStandardResults(hands[i], hands[i + 1])).toBeGreaterThan(0);
    }
  });

  it('驗證無副牌平手規則（葫蘆不比對子、4條/3條/2對/1對不比散牌）', () => {
    // 葫蘆 33366 == 33311
    expect(
      compareStandardResults(evalVals(3, 3, 3, 6, 6), evalVals(3, 3, 3, 1, 1))
    ).toBe(0);

    // 4 條 44446 == 44441
    expect(
      compareStandardResults(evalVals(4, 4, 4, 4, 6), evalVals(4, 4, 4, 4, 1))
    ).toBe(0);

    // 3 條 55564 == 55521
    expect(
      compareStandardResults(evalVals(5, 5, 5, 6, 4), evalVals(5, 5, 5, 2, 1))
    ).toBe(0);

    // 2 對：大對與小對相同時，不比第 5 粒散牌 (66225 == 66221)
    expect(
      compareStandardResults(evalVals(6, 6, 2, 2, 5), evalVals(6, 6, 2, 2, 1))
    ).toBe(0);
    // 2 對：大對同，比小對 (66441 > 66335)
    expect(
      compareStandardResults(evalVals(6, 6, 4, 4, 1), evalVals(6, 6, 3, 3, 5))
    ).toBeGreaterThan(0);

    // 1 對 22654 == 22431
    expect(
      compareStandardResults(evalVals(2, 2, 6, 5, 4), evalVals(2, 2, 4, 3, 1))
    ).toBe(0);
  });

  it('驗證散牌總和比較與 2-4 粒骰即時預覽', () => {
    // 5 粒無對無順散牌比較總和
    const h19 = evalVals(1, 3, 4, 5, 6);
    const h17 = evalVals(1, 2, 3, 5, 6);
    expect(h19.rank).toBe(HandRank.HIGH_CARD);
    expect(h19.primaryValue).toBe(19);
    expect(compareStandardResults(h19, h17)).toBeGreaterThan(0);

    // 2-4 粒即時預覽
    expect(evalVals(4, 4).rank).toBe(HandRank.ONE_PAIR);
    expect(evalVals(5, 5, 5).rank).toBe(HandRank.THREE_OF_A_KIND);
    expect(evalVals(2, 2, 6, 6).rank).toBe(HandRank.TWO_PAIR);
    // 4 粒連號不應提前誤判為 5 粒順子
    expect(evalVals(2, 3, 4, 5).rank).toBe(HandRank.HIGH_CARD);
  });
});
