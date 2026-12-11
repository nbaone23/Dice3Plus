import {
  applyTimeoutAutoFill,
  commitPlayerSkill,
  confirmPlayerTurn,
  isPlacementPhase,
  placeHandDie,
} from '../engine/gameMachine';
import {
  DieItem,
  GameState,
  LaneIndex,
  LaneState,
  SkillAction,
} from '../engine/types';

export interface PlacedSlotEntry {
  lane: LaneIndex;
  slot: 0 | 1 | 2 | 'SD';
  dieId: string;
}

export type HostToGuestMessage =
  | {
      type: 'HOST_FULL_SYNC';
      state: GameState;
    }
  | {
      type: 'HOST_META_UPDATE';
      p1Confirmed: boolean;
      timerSecondsLeft: number;
      timerTotalSeconds: number;
      timerPaused: boolean;
      untimedMode: boolean;
    }
  | {
      type: 'HOST_TIMER_EXPIRED';
    };

export type GuestToHostMessage =
  | {
      type: 'GUEST_HELLO';
      guestName: string;
    }
  | {
      type: 'GUEST_R2_SKILL_COMMIT';
      action: SkillAction;
    }
  | {
      type: 'GUEST_R3_REROLL';
      selectedIds: string[];
      skip: boolean;
    }
  | {
      type: 'GUEST_PLACEMENT_COMMIT';
      placements: PlacedSlotEntry[];
      isTimeout: boolean;
    }
  | {
      type: 'GUEST_UI_ACTION';
      action: 'ADVANCE_REVEAL' | 'TOGGLE_PAUSE' | 'TOGGLE_UNTIMED' | 'REMATCH';
    };

export type OnlineWireMessage = HostToGuestMessage | GuestToHostMessage;

export const PEER_ID_PREFIX = 'dice-trio-plus-hk-v2-';

export function roomCodeToPeerId(code: string): string {
  return `${PEER_ID_PREFIX}${code.trim().toUpperCase()}`;
}

export function generateRoomCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

/**
 * Strips all secret P1 information (P1's private hand values, P1's unlocked current-round dice,
 * P1's secret 2 skill cards & pending skill action, P1's reroll records, and unrevealed `?` mystery terrain)
 * before sending state to Guest.
 */
export function sanitizeStateForGuest(authState: GameState): GameState {
  const hidePlacementSecrets = isPlacementPhase(authState.phase);

  const sanitizedLanes = authState.lanes.map((lane): LaneState => {
    const p1Slots = lane.slots.P1.map((d) =>
      hidePlacementSecrets && d && !d.locked ? null : d
    ) as [DieItem | null, DieItem | null, DieItem | null];

    const p1Sd =
      hidePlacementSecrets &&
      lane.suddenDeathSlot.P1 &&
      !lane.suddenDeathSlot.P1.locked
        ? null
        : lane.suddenDeathSlot.P1;

    return {
      ...lane,
      terrain: lane.terrainRevealed ? lane.terrain : 'NORMAL',
      slots: {
        P1: p1Slots,
        P2: [...lane.slots.P2] as [DieItem | null, DieItem | null, DieItem | null],
      },
      suddenDeathSlot: {
        P1: p1Sd,
        P2: lane.suddenDeathSlot.P2,
      },
    };
  }) as [LaneState, LaneState, LaneState];

  const maskedP1Hand: DieItem[] = authState.players.P1.hand.map((d) => ({
    id: d.id,
    value: authState.phase === 'GAME_OVER' ? d.value : 1,
  }));

  return {
    ...authState,
    lanes: sanitizedLanes,
    players: {
      P1: {
        ...authState.players.P1,
        hand: maskedP1Hand,
        selectedRerollIds: [],
        skills:
          authState.phase === 'GAME_OVER' ? authState.players.P1.skills : [],
        pendingSkillAction: null,
      },
      P2: {
        ...authState.players.P2,
        pendingSkillAction: null,
      },
    },
    lastRerollRecords: authState.lastRerollRecords.filter(
      (r) => r.player === 'P2'
    ),
  };
}

export function extractUnlockedPlacements(
  state: GameState,
  player: 'P1' | 'P2'
): PlacedSlotEntry[] {
  const entries: PlacedSlotEntry[] = [];
  for (const lane of state.lanes) {
    if (state.phase === 'SUDDEN_DEATH_PLACE') {
      const sd = lane.suddenDeathSlot[player];
      if (sd && !sd.locked) {
        entries.push({ lane: lane.index, slot: 'SD', dieId: sd.id });
      }
    } else {
      ([0, 1, 2] as const).forEach((sIdx) => {
        const d = lane.slots[player][sIdx];
        if (d && !d.locked) {
          entries.push({ lane: lane.index, slot: sIdx, dieId: d.id });
        }
      });
    }
  }
  return entries;
}

export function applyGuestSkillOnHost(
  authState: GameState,
  action: SkillAction
): GameState {
  if (authState.phase !== 'R2_SKILL') return authState;
  if (authState.players.P2.confirmed) return authState;
  return commitPlayerSkill(authState, 'P2', action);
}

export function applyGuestCommitOnHost(
  authState: GameState,
  placements: PlacedSlotEntry[],
  isTimeout: boolean
): GameState {
  if (!isPlacementPhase(authState.phase)) return authState;
  if (authState.players.P2.confirmed) return authState;

  let working = authState;
  if (working.phase === 'R3_TURN' && !working.players.P2.rerollDone) {
    working = {
      ...working,
      players: {
        ...working.players,
        P2: {
          ...working.players.P2,
          rerollDone: true,
          selectedRerollIds: [],
        },
      },
    };
  }

  for (const entry of placements) {
    working = placeHandDie(
      working,
      'P2',
      entry.dieId,
      entry.lane,
      entry.slot
    );
  }

  if (isTimeout) {
    return applyTimeoutAutoFill(working, 'P2');
  }

  return confirmPlayerTurn(working, 'P2');
}
