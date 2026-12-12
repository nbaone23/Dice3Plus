import { describe, expect, it } from 'vitest';
import {
  advanceFromReveal,
  applyTimeoutAutoFill,
  commitPlayerSkill,
  confirmPlayerTurn,
  createNewGame,
  placeHandDie,
} from '../gameMachine';
import {
  applyGuestCommitOnHost,
  applyGuestSkillOnHost,
  extractUnlockedPlacements,
  sanitizeStateForGuest,
} from '../../network/onlineProtocol';

describe('onlineProtocol (V2.0 3Dice+ 防偷看與 R2_SKILL 連線同步測試)', () => {
  it('隱藏房主暗骰、手牌、未揭曉地形以及 2 張暗藏破局技能卡，並支援 R2_SKILL 同步結算', () => {
    let hostState = createNewGame({
      mode: 'ONLINE',
      forcedMysteryLane: 1,
      forcedSpecialTerrain: 'WILD_ONES',
      forcedSkills: {
        P1: ['SHUFFLE_TERRAIN', 'MOVE_OWN_DIE'],
        P2: ['REROLL_PUBLIC', 'SWAP_ENEMY_SAME_LANE'],
      },
    });

    const p1d0 = hostState.players.P1.hand[0];
    const p1d1 = hostState.players.P1.hand[1];
    hostState = placeHandDie(hostState, 'P1', p1d0.id, 0, 0);
    hostState = placeHandDie(hostState, 'P1', p1d1.id, 1, 0);
    hostState = confirmPlayerTurn(hostState, 'P1');

    const guestView = sanitizeStateForGuest(hostState);
    expect(guestView.players.P1.confirmed).toBe(true);
    expect(guestView.lanes[0].slots.P1[0]).toBeNull();
    expect(guestView.lanes[1].terrain).toBe('NORMAL');
    // Host's 2 secret skills must NOT leak to Guest!
    expect(guestView.players.P1.skills).toEqual([]);
    expect(guestView.players.P2.skills).toEqual([
      'REROLL_PUBLIC',
      'SWAP_ENEMY_SAME_LANE',
    ]);

    let guestLocal = guestView;
    guestLocal = placeHandDie(
      guestLocal,
      'P2',
      guestLocal.players.P2.hand[0].id,
      0,
      0
    );
    guestLocal = placeHandDie(
      guestLocal,
      'P2',
      guestLocal.players.P2.hand[0].id,
      2,
      0
    );
    const placements = extractUnlockedPlacements(guestLocal, 'P2');
    hostState = applyGuestCommitOnHost(hostState, placements, false);
    expect(hostState.phase).toBe('R1_REVEAL');

    // Advance through R2 (3 dice) into R2_SKILL
    hostState = advanceFromReveal(hostState);
    hostState = applyTimeoutAutoFill(hostState, 'P1');
    hostState = applyTimeoutAutoFill(hostState, 'P2');
    expect(hostState.phase).toBe('R2_REVEAL');
    hostState = advanceFromReveal(hostState);
    expect(hostState.phase).toBe('R2_SKILL');

    // Host secretly commits SHUFFLE_TERRAIN -> Guest still must not see Host's pendingSkillAction!
    hostState = commitPlayerSkill(hostState, 'P1', {
      type: 'SHUFFLE_TERRAIN',
      skillId: 'SHUFFLE_TERRAIN',
    });
    const guestMidSkill = sanitizeStateForGuest(hostState);
    expect(guestMidSkill.players.P1.confirmed).toBe(true);
    expect(guestMidSkill.players.P1.pendingSkillAction).toBeNull();

    // Guest commits REROLL_PUBLIC -> triggers R2_SKILL_REVEAL!
    hostState = applyGuestSkillOnHost(hostState, {
      type: 'REROLL_PUBLIC',
      skillId: 'REROLL_PUBLIC',
      lane: 0,
      publicIndex: 0,
    });
    expect(hostState.phase).toBe('R2_SKILL_REVEAL');
    expect(hostState.lanes[1].terrain).not.toBe('WILD_ONES');
    expect(hostState.lastSkillRecords).toHaveLength(2);
  });
});
