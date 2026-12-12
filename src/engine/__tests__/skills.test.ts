import { describe, expect, it } from 'vitest';
import {
  advanceFromReveal,
  applyTimeoutAutoFill,
  commitPlayerSkill,
  createNewGame,
} from '../gameMachine';
import { executeSingleSkill } from '../skills';
import { DieValue } from '../types';

function makeRng(seed = 101): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('skills (V2.0 6 大破局主動技與落後方後手結算測試)', () => {
  it('6 款破局主動技均可獨立正確改寫盤面而不破壞骰子總數', () => {
    const rng = makeRng(55);
    let state = createNewGame({
      mode: 'PASS_AND_PLAY',
      forcedMysteryLane: 1,
      forcedSpecialTerrain: 'ODD_ZONE',
      forcedSkills: {
        P1: ['SWAP_PUBLIC_HAND', 'SWAP_ENEMY_SAME_LANE'],
        P2: ['MOVE_OWN_DIE', 'SWAP_PUBLIC'],
      },
      rng,
    });

    // Fast-forward through R1 (2) and R2 (3)
    state = applyTimeoutAutoFill(state, 'P1', rng);
    state = applyTimeoutAutoFill(state, 'P2', rng);
    state = advanceFromReveal(state, rng);
    state = applyTimeoutAutoFill(state, 'P1', rng);
    state = applyTimeoutAutoFill(state, 'P2', rng);
    state = advanceFromReveal(state, rng);
    expect(state.phase).toBe('R2_SKILL');

    // 1. SWAP_PUBLIC_HAND (偷龍轉鳳：公共骰 ↔ 手牌)
    const handTarget = state.players.P1.hand[0];
    const pubBefore = state.lanes[2].publicDice[1];
    const s1 = executeSingleSkill(
      state,
      'P1',
      {
        type: 'SWAP_PUBLIC_HAND',
        skillId: 'SWAP_PUBLIC_HAND',
        lane: 2,
        publicIndex: 1,
        handDieId: handTarget.id,
      },
      rng
    ).nextState;
    expect(s1.lanes[2].publicDice[1].id).toBe(handTarget.id);
    expect(s1.lanes[2].publicDice[1].value).toBe(handTarget.value);
    expect(s1.players.P1.hand.some((d) => d.id === pubBefore.id)).toBe(true);
    expect(s1.players.P1.hand.some((d) => d.id === handTarget.id)).toBe(false);
    expect(s1.players.P1.hand).toHaveLength(5);

    // 2. SWAP_ENEMY_SAME_LANE (移花接木：同線敵我私骰互換)
    const ownBefore = state.lanes[0].slots.P1[0]!;
    const enemyBefore = state.lanes[0].slots.P2[0]!;
    const s2 = executeSingleSkill(
      state,
      'P1',
      {
        type: 'SWAP_ENEMY_SAME_LANE',
        skillId: 'SWAP_ENEMY_SAME_LANE',
        lane: 0,
        ownSlot: 0,
        enemySlot: 0,
      },
      rng
    ).nextState;
    expect(s2.lanes[0].slots.P1[0]?.value).toBe(enemyBefore.value);
    expect(s2.lanes[0].slots.P2[0]?.value).toBe(ownBefore.value);
    const countDice = (st: typeof state, p: 'P1' | 'P2') =>
      st.lanes.reduce(
        (acc, l) => acc + l.slots[p].filter((d) => d !== null).length,
        0
      );
    expect(countDice(s2, 'P1')).toBe(5);
    expect(countDice(s2, 'P2')).toBe(5);

    // 3. MOVE_OWN_DIE (調兵遣將)
    // applyTimeoutAutoFill fills Lane 0 (3) and Lane 1 (2), so Lane 2 is empty!
    const movedId = state.lanes[0].slots.P2[0]!.id;
    const s3 = executeSingleSkill(
      state,
      'P2',
      {
        type: 'MOVE_OWN_DIE',
        skillId: 'MOVE_OWN_DIE',
        fromLane: 0,
        fromSlot: 0,
        toLane: 2,
      },
      rng
    ).nextState;
    expect(s3.lanes[0].slots.P2[0]).toBeNull();
    expect(s3.lanes[2].slots.P2[0]?.id).toBe(movedId);

    // 4. SWAP_PUBLIC (雙線換日)
    const pubA = state.lanes[0].publicDice[0].id;
    const pubB = state.lanes[2].publicDice[1].id;
    const s4 = executeSingleSkill(
      state,
      'P2',
      {
        type: 'SWAP_PUBLIC',
        skillId: 'SWAP_PUBLIC',
        laneA: 0,
        publicIndexA: 0,
        laneB: 2,
        publicIndexB: 1,
      },
      rng
    ).nextState;
    expect(s4.lanes[0].publicDice[0].id).toBe(pubB);
    expect(s4.lanes[2].publicDice[1].id).toBe(pubA);

    // 5 & 6. REROLL_PUBLIC & SHUFFLE_TERRAIN
    state.players.P1.skills = ['REROLL_PUBLIC', 'SHUFFLE_TERRAIN'];
    const s5 = executeSingleSkill(
      state,
      'P1',
      {
        type: 'REROLL_PUBLIC',
        skillId: 'REROLL_PUBLIC',
        lane: 1,
        publicIndex: 0,
      },
      () => 0.99
    ).nextState;
    expect(s5.lanes[1].publicDice[0].value).toBe(6);

    const oldTerrain = state.lanes[1].terrain;
    const s6 = executeSingleSkill(
      state,
      'P1',
      {
        type: 'SHUFFLE_TERRAIN',
        skillId: 'SHUFFLE_TERRAIN',
      },
      rng
    ).nextState;
    expect(s6.lanes[1].terrain).not.toBe(oldTerrain);
    expect(s6.lanes[1].terrain).not.toBe('NORMAL');
  });

  it('落後方後手生效測試：雙方同時重擲同一粒公共骰時，場上落後方後手覆蓋結果', () => {
    const rng = makeRng(77);
    let state = createNewGame({
      mode: 'PASS_AND_PLAY',
      forcedSkills: {
        P1: ['REROLL_PUBLIC', 'MOVE_OWN_DIE'],
        P2: ['REROLL_PUBLIC', 'MOVE_OWN_DIE'],
      },
      rng,
    });

    const mk = (id: string, value: DieValue) => ({
      id,
      value,
      locked: true,
    });

    // Construct R2_SKILL board where P1 leads 2 lanes (Lane 0 & Lane 1), so P2 is trailing!
    state.phase = 'R2_SKILL';
    state.lanes[0].terrain = 'NORMAL';
    state.lanes[0].terrainRevealed = true;
    state.lanes[0].publicDice = [mk('p0a', 5), mk('p0b', 5)];
    state.lanes[0].slots.P1 = [mk('1a', 5), mk('1b', 5), null];
    state.lanes[0].slots.P2 = [mk('2a', 1), mk('2b', 2), null];

    state.lanes[1].terrain = 'NORMAL';
    state.lanes[1].terrainRevealed = true;
    state.lanes[1].publicDice = [mk('p1a', 4), mk('p1b', 4)];
    state.lanes[1].slots.P1 = [mk('1c', 4), mk('1d', 4), null];
    state.lanes[1].slots.P2 = [mk('2c', 1), mk('2d', 2), null];

    state.lanes[2].terrain = 'NORMAL';
    state.lanes[2].terrainRevealed = true;
    state.lanes[2].publicDice = [mk('p2a', 3), mk('p2b', 3)];
    state.lanes[2].slots.P1 = [mk('1e', 1), null, null];
    state.lanes[2].slots.P2 = [mk('2e', 3), null, null];

    // First rng roll (for leading P1) -> 0.01 (1點); Second rng roll (for trailing P2) -> 0.99 (6點)
    let call = 0;
    const seqRng = () => (call++ === 0 ? 0.01 : 0.99);

    state = commitPlayerSkill(
      state,
      'P1',
      { type: 'REROLL_PUBLIC', skillId: 'REROLL_PUBLIC', lane: 0, publicIndex: 0 },
      seqRng
    );
    state = commitPlayerSkill(
      state,
      'P2',
      { type: 'REROLL_PUBLIC', skillId: 'REROLL_PUBLIC', lane: 0, publicIndex: 0 },
      seqRng
    );

    expect(state.phase).toBe('R2_SKILL_REVEAL');
    expect(state.skillResolutionOrder).toEqual(['P1', 'P2']);
    // Trailing P2's roll (6) resolved second and overrode leading P1's roll (1)!
    expect(state.lanes[0].publicDice[0].value).toBe(6);
  });
});
