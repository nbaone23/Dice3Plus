import { describe, expect, it } from 'vitest';
import { computeAIMove } from '../ai';
import {
  advanceFromReveal,
  applyTimeoutAutoFill,
  commitPlayerSkill,
  commitR3Reroll,
  confirmPlayerTurn,
  createNewGame,
  getRoundPlacedEntries,
  moveOrSwapBoardDie,
  placeHandDie,
  returnBoardDieToHand,
  toggleRerollSelection,
} from '../gameMachine';
import { DieValue } from '../types';

function makeDeterministicRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('gameMachine (V2.0 2-3-4 + R2_SKILL) 全流程測試', () => {
  it('超時邏輯測試：保留當回合已放骰子，缺少數量由左至右補齊並自動確認', () => {
    const rng = makeDeterministicRng(7);
    let state = createNewGame({ mode: 'PASS_AND_PLAY', rng });
    expect(state.players.P1.skills).toHaveLength(2);
    expect(state.players.P2.skills).toHaveLength(2);

    const manualDie = state.players.P1.hand[0];
    state = placeHandDie(state, 'P1', manualDie.id, 2, 1);
    expect(state.lanes[2].slots.P1[1]?.id).toBe(manualDie.id);

    state = applyTimeoutAutoFill(state, 'P1', rng);
    expect(state.players.P1.confirmed).toBe(true);
    expect(state.lanes[2].slots.P1[1]?.id).toBe(manualDie.id);
    expect(state.lanes[0].slots.P1[0]).not.toBeNull();
    expect(state.players.P1.hand.length).toBe(8);

    state = applyTimeoutAutoFill(state, 'P2', rng);
    expect(state.phase).toBe('R1_REVEAL');
    expect(state.lanes.every((l) => l.terrainRevealed)).toBe(true);
  });

  it('2-3-4 節奏與 R2_SKILL 測試：R1 放 2、R2 放 3、R2 技能階段、R3 放 4 完整銜接', () => {
    const rng = makeDeterministicRng(2026);
    let state = createNewGame({ mode: 'AI_STRATEGY', rng });

    // R1 (2 dice) -> R1_REVEAL -> R2_PLACE
    state = applyTimeoutAutoFill(state, 'P1', rng);
    state = computeAIMove(state, rng);
    expect(state.phase).toBe('R1_REVEAL');
    expect(getRoundPlacedEntries(state.lanes, 'P2', 1)).toHaveLength(2);
    expect(state.players.P1.hand).toHaveLength(8);
    state = advanceFromReveal(state, rng);
    expect(state.phase).toBe('R2_PLACE');

    // R2 (3 dice) -> R2_REVEAL -> R2_SKILL
    state = applyTimeoutAutoFill(state, 'P1', rng);
    state = computeAIMove(state, rng);
    expect(state.phase).toBe('R2_REVEAL');
    expect(getRoundPlacedEntries(state.lanes, 'P2', 2)).toHaveLength(3);
    expect(state.players.P1.hand).toHaveLength(5);
    state = advanceFromReveal(state, rng);
    expect(state.phase).toBe('R2_SKILL');
    expect(state.timerSecondsLeft).toBe(60);

    // R2_SKILL -> R2_SKILL_REVEAL -> R3_TURN
    state = commitPlayerSkill(state, 'P1', { type: 'SKIP' }, rng);
    state = computeAIMove(state, rng);
    expect(state.phase).toBe('R2_SKILL_REVEAL');
    expect(state.lastSkillRecords).toHaveLength(2);
    state = advanceFromReveal(state, rng);
    expect(state.phase).toBe('R3_TURN');

    // R3 Reroll + 4 dice placement -> leaves 1 die in hand for Sudden Death
    const r3DieA = state.players.P1.hand[0];
    state = toggleRerollSelection(state, 'P1', r3DieA.id);
    state = { ...state, timerSecondsLeft: 32 };
    state = commitR3Reroll(state, 'P1', false, rng);
    expect(state.timerSecondsLeft).toBe(60);

    state = applyTimeoutAutoFill(state, 'P1', rng);
    state = computeAIMove(state, rng);
    expect(state.phase).toBe('FINAL_REVEAL');
    expect(state.players.P1.hand).toHaveLength(1);
    expect(state.players.P2.hand).toHaveLength(1);
    expect(getRoundPlacedEntries(state.lanes, 'P1', 3)).toHaveLength(4);
  });

  it('操作鎖定與加時賽測試：已鎖定骰不可退回；1勝1負1和觸發第10粒骰加時 6 選 5', () => {
    const rng = makeDeterministicRng(123);
    let state = createNewGame({
      mode: 'PASS_AND_PLAY',
      forcedMysteryLane: 1,
      forcedSpecialTerrain: 'SUM_SHOWDOWN',
      rng,
    });

    const mk = (id: string, value: DieValue, locked = true) => ({
      id,
      value,
      locked,
    });

    state.phase = 'R3_TURN';
    state.lanes[0].terrain = 'NORMAL';
    state.lanes[0].publicDice = [mk('p0a', 6), mk('p0b', 6)];
    state.lanes[0].slots.P1 = [mk('1a', 6), mk('1b', 6), mk('1c', 6, false)];
    state.lanes[0].slots.P2 = [mk('2a', 2), mk('2b', 2), mk('2c', 2, false)];

    state.lanes[1].terrain = 'SUM_SHOWDOWN';
    state.lanes[1].terrainRevealed = true;
    state.lanes[1].publicDice = [mk('p1a', 3), mk('p1b', 3)];
    state.lanes[1].slots.P1 = [mk('1d', 4), mk('1e', 4, false), mk('1f', 4, false)];
    state.lanes[1].slots.P2 = [mk('2d', 4), mk('2e', 4, false), mk('2f', 4, false)];

    state.lanes[2].terrain = 'NORMAL';
    state.lanes[2].publicDice = [mk('p2a', 5), mk('p2b', 5)];
    state.lanes[2].slots.P1 = [mk('1g', 1), mk('1h', 1), mk('1i', 2, false)];
    state.lanes[2].slots.P2 = [mk('2g', 5), mk('2h', 5), mk('2i', 5, false)];

    // Locked die cannot be returned
    expect(returnBoardDieToHand(state, 'P1', 0, 0).lanes[0].slots.P1[0]?.id).toBe(
      '1a'
    );
    // Unlocked dice can swap
    const swapped = moveOrSwapBoardDie(state, 'P1', 0, 2, 2, 2);
    expect(swapped.lanes[0].slots.P1[2]?.id).toBe('1i');

    state.players.P1.hand = [{ id: 'p1-10th', value: 1 }];
    state.players.P1.rerollDone = true;
    state.players.P2.hand = [{ id: 'p2-10th', value: 1 }];
    state.players.P2.rerollDone = true;

    state = confirmPlayerTurn(state, 'P1');
    state = confirmPlayerTurn(state, 'P2');
    expect(state.phase).toBe('FINAL_REVEAL');

    let callIdx = 0;
    const customRng = () => (callIdx++ === 0 ? 0.99 : 0.01);
    state = advanceFromReveal(state, customRng);
    expect(state.phase).toBe('SUDDEN_DEATH_PLACE');
    expect(state.timerSecondsLeft).toBe(60);

    state = placeHandDie(state, 'P1', 'p1-10th', 1, 'SD');
    state = confirmPlayerTurn(state, 'P1');
    state = placeHandDie(state, 'P2', 'p2-10th', 1, 'SD');
    state = confirmPlayerTurn(state, 'P2');

    expect(state.phase).toBe('SUDDEN_DEATH_REVEAL');
    expect(state.lanes[1].outcome).toBe('P1_WIN');
  });
});
