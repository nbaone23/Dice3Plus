import {
  computeR2SkillOrder,
  drawInitialSkills,
  executeSingleSkill,
  validateSkillAction,
} from './skills';
import { resolveLaneOutcome, SPECIAL_TERRAIN_POOL } from './terrains';
import {
  DieItem,
  DieValue,
  GameMode,
  GameState,
  LaneIndex,
  LaneState,
  PlayerId,
  RerollRecord,
  Scoreboard,
  SkillAction,
  SkillId,
  TerrainId,
  TurnPhase,
} from './types';

export const PHASE_DURATION_SECONDS: Record<TurnPhase, number> = {
  R1_PLACE: 60,
  R1_REVEAL: 0,
  R2_PLACE: 60,
  R2_REVEAL: 0,
  R2_SKILL: 60,
  R2_SKILL_REVEAL: 0,
  R3_TURN: 60,
  FINAL_REVEAL: 0,
  SUDDEN_DEATH_PLACE: 60,
  SUDDEN_DEATH_REVEAL: 0,
  GAME_OVER: 0,
};

let uidCounter = 1;
export function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter}`;
}

export function rollDieValue(rng: () => number = Math.random): DieValue {
  const n = Math.floor(rng() * 6) + 1;
  return Math.max(1, Math.min(6, n)) as DieValue;
}

export function sortHand(hand: DieItem[]): DieItem[] {
  return [...hand].sort((a, b) =>
    a.value !== b.value ? a.value - b.value : a.id.localeCompare(b.id)
  );
}

/**
 * V2.0 (3Dice+) 2 - 3 - 4 placement rhythm (+ 10th die reserved for Sudden Death).
 */
export function getRequiredPlacements(phase: TurnPhase): number {
  switch (phase) {
    case 'R1_PLACE':
      return 2;
    case 'R2_PLACE':
      return 3;
    case 'R3_TURN':
      return 4;
    case 'SUDDEN_DEATH_PLACE':
      return 1;
    default:
      return 0;
  }
}

export function getCurrentRoundTag(phase: TurnPhase): 1 | 2 | 3 | 'SD' {
  switch (phase) {
    case 'R1_PLACE':
    case 'R1_REVEAL':
      return 1;
    case 'R2_PLACE':
    case 'R2_REVEAL':
    case 'R2_SKILL':
    case 'R2_SKILL_REVEAL':
      return 2;
    case 'R3_TURN':
    case 'FINAL_REVEAL':
      return 3;
    default:
      return 'SD';
  }
}

export function getPlacedCountThisRound(
  state: GameState,
  player: PlayerId
): number {
  if (state.phase === 'SUDDEN_DEATH_PLACE') {
    return state.lanes.reduce(
      (acc, lane) =>
        acc +
        (lane.suddenDeathSlot[player] && !lane.suddenDeathSlot[player]!.locked
          ? 1
          : 0),
      0
    );
  }

  let count = 0;
  for (const lane of state.lanes) {
    for (const die of lane.slots[player]) {
      if (die && !die.locked) {
        count += 1;
      }
    }
  }
  return count;
}

export function getLaneDiceForPlayer(
  lane: LaneState,
  player: PlayerId,
  options?: { hideOpponentUnlocked?: boolean; viewer?: PlayerId }
): DieItem[] {
  const hideUnlocked =
    options?.hideOpponentUnlocked &&
    options.viewer &&
    options.viewer !== player;

  const privateDice = lane.slots[player].filter((d): d is DieItem => {
    if (!d) return false;
    if (hideUnlocked && !d.locked) return false;
    return true;
  });

  const sdDie = lane.suddenDeathSlot[player];
  const includeSd = sdDie && !(hideUnlocked && !sdDie.locked) ? [sdDie] : [];

  return [...lane.publicDice, ...privateDice, ...includeSd];
}

export interface RevealedPlacementEntry {
  die: DieItem;
  laneIndex: LaneIndex;
  laneTitle: string;
  slotIndex: 0 | 1 | 2 | 'SD';
}

export function getRoundPlacedEntries(
  lanes: [LaneState, LaneState, LaneState],
  player: PlayerId,
  roundTag: 1 | 2 | 3 | 'SD'
): RevealedPlacementEntry[] {
  const entries: RevealedPlacementEntry[] = [];
  for (const lane of lanes) {
    if (roundTag === 'SD') {
      const sd = lane.suddenDeathSlot[player];
      if (sd && sd.roundPlaced === 'SD') {
        entries.push({
          die: sd,
          laneIndex: lane.index,
          laneTitle: lane.title,
          slotIndex: 'SD',
        });
      }
    } else {
      ([0, 1, 2] as const).forEach((sIdx) => {
        const d = lane.slots[player][sIdx];
        if (d && d.roundPlaced === roundTag) {
          entries.push({
            die: d,
            laneIndex: lane.index,
            laneTitle: lane.title,
            slotIndex: sIdx,
          });
        }
      });
    }
  }
  return entries;
}

export interface CreateGameOptions {
  mode: GameMode;
  untimedMode?: boolean;
  scoreboard?: Scoreboard;
  p1Name?: string;
  p2Name?: string;
  forcedMysteryLane?: LaneIndex;
  forcedSpecialTerrain?: TerrainId;
  forcedSkills?: Partial<Record<PlayerId, [SkillId, SkillId]>>;
  rng?: () => number;
}

export function createNewGame(options: CreateGameOptions): GameState {
  const rng = options.rng ?? Math.random;
  const mysteryLane =
    options.forcedMysteryLane ?? (Math.floor(rng() * 3) as LaneIndex);
  const specialTerrain =
    options.forcedSpecialTerrain ??
    SPECIAL_TERRAIN_POOL[Math.floor(rng() * SPECIAL_TERRAIN_POOL.length)];

  const laneTitles = ['左路戰線', '中路戰線', '右路戰線'] as const;
  const lanes = ([0, 1, 2] as LaneIndex[]).map((idx): LaneState => {
    const isMyst = idx === mysteryLane;
    return {
      index: idx,
      title: laneTitles[idx],
      publicDice: [
        { id: nextUid(`pub-${idx}-a`), value: rollDieValue(rng), locked: true },
        { id: nextUid(`pub-${idx}-b`), value: rollDieValue(rng), locked: true },
      ],
      terrain: isMyst ? specialTerrain : 'NORMAL',
      isMystery: isMyst,
      terrainRevealed: !isMyst,
      slots: {
        P1: [null, null, null],
        P2: [null, null, null],
      },
      suddenDeathSlot: {
        P1: null,
        P2: null,
      },
      outcome: null,
    };
  }) as [LaneState, LaneState, LaneState];

  const makeHand = (p: PlayerId): DieItem[] =>
    sortHand(
      Array.from({ length: 10 }, (_, i) => ({
        id: nextUid(`${p}-d${i}`),
        value: rollDieValue(rng),
      }))
    );

  const p1Skills = options.forcedSkills?.P1 ?? drawInitialSkills(rng);
  const p2Skills = options.forcedSkills?.P2 ?? drawInitialSkills(rng);

  const defaultP2Name =
    options.mode === 'ONLINE'
      ? '連線好友'
      : options.mode === 'PASS_AND_PLAY'
      ? '玩家 2'
      : options.mode === 'AI_EASY'
      ? '輕鬆 AI'
      : '策略 AI';

  return {
    mode: options.mode,
    phase: 'R1_PLACE',
    lanes,
    players: {
      P1: {
        id: 'P1',
        name: options.p1Name ?? (options.mode === 'ONLINE' ? '房主 (P1)' : '玩家 1'),
        hand: makeHand('P1'),
        confirmed: false,
        rerollDone: false,
        selectedRerollIds: [],
        skills: p1Skills,
        usedSkillId: null,
        pendingSkillAction: null,
      },
      P2: {
        id: 'P2',
        name: options.p2Name ?? defaultP2Name,
        hand: makeHand('P2'),
        confirmed: false,
        rerollDone: false,
        selectedRerollIds: [],
        skills: p2Skills,
        usedSkillId: null,
        pendingSkillAction: null,
      },
    },
    activePassPlayer: 'P1',
    passCurtainOpen: false,
    timerSecondsLeft: PHASE_DURATION_SECONDS.R1_PLACE,
    timerTotalSeconds: PHASE_DURATION_SECONDS.R1_PLACE,
    timerPaused: false,
    untimedMode: options.untimedMode ?? false,
    matchWinner: null,
    wasSuddenDeath: false,
    scoreboard: options.scoreboard ?? { p1Wins: 0, p2Wins: 0, draws: 0 },
    lastAnimatedDieIds: [],
    lastRerollRecords: [],
    rerollSeq: 0,
    lastSkillRecords: [],
    skillResolutionOrder: null,
  };
}

function cloneLanes(
  lanes: [LaneState, LaneState, LaneState],
  clearSkillMod: boolean = false
): [LaneState, LaneState, LaneState] {
  const clean = (d: DieItem | null): DieItem | null => {
    if (!d) return null;
    if (!clearSkillMod) return { ...d };
    const copy = { ...d };
    delete copy.skillModified;
    return copy;
  };
  return lanes.map((lane) => ({
    ...lane,
    publicDice: [
      clean(lane.publicDice[0])!,
      clean(lane.publicDice[1])!,
    ] as [DieItem, DieItem],
    slots: {
      P1: lane.slots.P1.map(clean) as [
        DieItem | null,
        DieItem | null,
        DieItem | null
      ],
      P2: lane.slots.P2.map(clean) as [
        DieItem | null,
        DieItem | null,
        DieItem | null
      ],
    },
    suddenDeathSlot: {
      P1: clean(lane.suddenDeathSlot.P1),
      P2: clean(lane.suddenDeathSlot.P2),
    },
  })) as [LaneState, LaneState, LaneState];
}

export function isPlacementPhase(phase: TurnPhase): boolean {
  return (
    phase === 'R1_PLACE' ||
    phase === 'R2_PLACE' ||
    phase === 'R3_TURN' ||
    phase === 'SUDDEN_DEATH_PLACE'
  );
}

export function isSkillPhase(phase: TurnPhase): boolean {
  return phase === 'R2_SKILL';
}

export function isDecisionPhase(phase: TurnPhase): boolean {
  return isPlacementPhase(phase) || isSkillPhase(phase);
}

export function placeHandDie(
  state: GameState,
  player: PlayerId,
  dieId: string,
  laneIndex: LaneIndex,
  slotIndex?: 0 | 1 | 2 | 'SD'
): GameState {
  if (!isPlacementPhase(state.phase)) return state;
  const pState = state.players[player];
  if (pState.confirmed) return state;
  if (state.phase === 'R3_TURN' && !pState.rerollDone) return state;

  const handIdx = pState.hand.findIndex((d) => d.id === dieId);
  if (handIdx === -1) return state;
  const handDie = pState.hand[handIdx];

  const lanes = cloneLanes(state.lanes);
  const lane = lanes[laneIndex];
  const roundTag = getCurrentRoundTag(state.phase);
  const placedCount = getPlacedCountThisRound(state, player);
  const required = getRequiredPlacements(state.phase);

  if (state.phase === 'SUDDEN_DEATH_PLACE' || slotIndex === 'SD') {
    if (state.phase !== 'SUDDEN_DEATH_PLACE') return state;

    const newHand = pState.hand.filter((d) => d.id !== dieId);
    for (const l of lanes) {
      const existingSd = l.suddenDeathSlot[player];
      if (existingSd && !existingSd.locked) {
        newHand.push({ id: existingSd.id, value: existingSd.value });
        l.suddenDeathSlot[player] = null;
      }
    }

    lane.suddenDeathSlot[player] = {
      id: handDie.id,
      value: handDie.value,
      locked: false,
      roundPlaced: 'SD',
    };

    return {
      ...state,
      lanes,
      players: {
        ...state.players,
        [player]: {
          ...pState,
          hand: sortHand(newHand),
        },
      },
    };
  }

  let targetSlot: 0 | 1 | 2 | undefined = slotIndex;
  if (targetSlot === undefined) {
    const emptyIdx = lane.slots[player].findIndex((s) => s === null);
    if (emptyIdx === -1) return state;
    targetSlot = emptyIdx as 0 | 1 | 2;
  }

  const existing = lane.slots[player][targetSlot];
  if (existing && existing.locked) {
    return state;
  }

  if (!existing && placedCount >= required) {
    return state;
  }

  const nextHand = pState.hand.filter((d) => d.id !== dieId);
  if (existing && !existing.locked) {
    nextHand.push({ id: existing.id, value: existing.value });
  }

  lane.slots[player][targetSlot] = {
    id: handDie.id,
    value: handDie.value,
    locked: false,
    roundPlaced: roundTag,
  };

  return {
    ...state,
    lanes,
    players: {
      ...state.players,
      [player]: {
        ...pState,
        hand: sortHand(nextHand),
      },
    },
  };
}

export function returnBoardDieToHand(
  state: GameState,
  player: PlayerId,
  laneIndex: LaneIndex,
  slotIndex: 0 | 1 | 2 | 'SD'
): GameState {
  if (!isPlacementPhase(state.phase)) return state;
  const pState = state.players[player];
  if (pState.confirmed) return state;

  const lanes = cloneLanes(state.lanes);
  const lane = lanes[laneIndex];

  if (slotIndex === 'SD') {
    const sdDie = lane.suddenDeathSlot[player];
    if (!sdDie || sdDie.locked) return state;
    lane.suddenDeathSlot[player] = null;
    return {
      ...state,
      lanes,
      players: {
        ...state.players,
        [player]: {
          ...pState,
          hand: sortHand([
            ...pState.hand,
            { id: sdDie.id, value: sdDie.value },
          ]),
        },
      },
    };
  }

  const existing = lane.slots[player][slotIndex];
  if (!existing || existing.locked) return state;

  lane.slots[player][slotIndex] = null;
  return {
    ...state,
    lanes,
    players: {
      ...state.players,
      [player]: {
        ...pState,
        hand: sortHand([
          ...pState.hand,
          { id: existing.id, value: existing.value },
        ]),
      },
    },
  };
}

export function moveOrSwapBoardDie(
  state: GameState,
  player: PlayerId,
  fromLane: LaneIndex,
  fromSlot: 0 | 1 | 2 | 'SD',
  toLane: LaneIndex,
  toSlot?: 0 | 1 | 2 | 'SD'
): GameState {
  if (!isPlacementPhase(state.phase)) return state;
  const pState = state.players[player];
  if (pState.confirmed) return state;

  const lanes = cloneLanes(state.lanes);

  if (state.phase === 'SUDDEN_DEATH_PLACE') {
    if (fromLane === toLane) return state;
    const src = lanes[fromLane].suddenDeathSlot[player];
    if (!src || src.locked) return state;
    const dst = lanes[toLane].suddenDeathSlot[player];
    if (dst && dst.locked) return state;

    lanes[toLane].suddenDeathSlot[player] = src;
    lanes[fromLane].suddenDeathSlot[player] = dst ?? null;
    return { ...state, lanes };
  }

  if (fromSlot === 'SD' || toSlot === 'SD') return state;

  const sourceDie = lanes[fromLane].slots[player][fromSlot];
  if (!sourceDie || sourceDie.locked) return state;

  let resolvedToSlot = toSlot;
  if (resolvedToSlot === undefined) {
    const emptyIdx = lanes[toLane].slots[player].findIndex((s) => s === null);
    if (emptyIdx === -1) return state;
    resolvedToSlot = emptyIdx as 0 | 1 | 2;
  }

  if (fromLane === toLane && fromSlot === resolvedToSlot) return state;

  const targetDie = lanes[toLane].slots[player][resolvedToSlot];
  if (targetDie && targetDie.locked) return state;

  lanes[toLane].slots[player][resolvedToSlot] = sourceDie;
  lanes[fromLane].slots[player][fromSlot] = targetDie ?? null;

  return { ...state, lanes };
}

export function toggleRerollSelection(
  state: GameState,
  player: PlayerId,
  dieId: string
): GameState {
  if (state.phase !== 'R3_TURN') return state;
  const pState = state.players[player];
  if (pState.confirmed || pState.rerollDone) return state;
  if (!pState.hand.some((d) => d.id === dieId)) return state;

  const exists = pState.selectedRerollIds.includes(dieId);
  let nextSelected: string[];
  if (exists) {
    nextSelected = pState.selectedRerollIds.filter((id) => id !== dieId);
  } else {
    if (pState.selectedRerollIds.length >= 3) return state;
    nextSelected = [...pState.selectedRerollIds, dieId];
  }

  return {
    ...state,
    players: {
      ...state.players,
      [player]: {
        ...pState,
        selectedRerollIds: nextSelected,
      },
    },
  };
}

export function commitR3Reroll(
  state: GameState,
  player: PlayerId,
  skip: boolean = false,
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'R3_TURN') return state;
  const pState = state.players[player];
  if (pState.confirmed || pState.rerollDone) return state;

  const idsToReroll = skip ? [] : pState.selectedRerollIds;
  const records: RerollRecord[] = [];
  const nextHand = sortHand(
    pState.hand.map((d) => {
      if (!idsToReroll.includes(d.id)) return d;
      const newVal = rollDieValue(rng);
      records.push({
        dieId: d.id,
        player,
        fromValue: d.value,
        toValue: newVal,
      });
      return { ...d, value: newVal };
    })
  );

  const isHumanTurn =
    state.mode === 'PASS_AND_PLAY'
      ? player === state.activePassPlayer
      : state.mode === 'ONLINE' || player === 'P1';
  const shouldEmitModal =
    (state.mode === 'PASS_AND_PLAY' ||
      state.mode === 'ONLINE' ||
      player === 'P1') &&
    records.length > 0;

  return {
    ...state,
    timerSecondsLeft: isHumanTurn
      ? PHASE_DURATION_SECONDS.R3_TURN
      : state.timerSecondsLeft,
    timerTotalSeconds: isHumanTurn
      ? PHASE_DURATION_SECONDS.R3_TURN
      : state.timerTotalSeconds,
    lastAnimatedDieIds: shouldEmitModal ? idsToReroll : state.lastAnimatedDieIds,
    lastRerollRecords: shouldEmitModal ? records : state.lastRerollRecords,
    rerollSeq: shouldEmitModal ? state.rerollSeq + 1 : state.rerollSeq,
    players: {
      ...state.players,
      [player]: {
        ...pState,
        hand: nextHand,
        rerollDone: true,
        selectedRerollIds: [],
      },
    },
  };
}

/**
 * Secretly commits a player's R2-End Active Skill choice (or SKIP).
 * Once BOTH P1 and P2 confirm, resolves both skills simultaneously
 * (leading player first, trailing player second!) and enters `R2_SKILL_REVEAL`.
 */
export function commitPlayerSkill(
  state: GameState,
  player: PlayerId,
  action: SkillAction,
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'R2_SKILL') return state;
  const pState = state.players[player];
  if (pState.confirmed) return state;

  const safeAction: SkillAction = validateSkillAction(state, player, action)
    ? action
    : { type: 'SKIP' };

  const nextPlayers = {
    ...state.players,
    [player]: {
      ...pState,
      confirmed: true,
      pendingSkillAction: safeAction,
    },
  };

  let nextState: GameState = {
    ...state,
    players: nextPlayers,
  };

  if (nextPlayers.P1.confirmed && nextPlayers.P2.confirmed) {
    const order = computeR2SkillOrder(nextState, rng);
    let working: GameState = {
      ...nextState,
      lanes: cloneLanes(nextState.lanes, true),
    };

    const actionFirst =
      working.players[order[0]].pendingSkillAction ?? { type: 'SKIP' };
    const resFirst = executeSingleSkill(working, order[0], actionFirst, rng);
    working = resFirst.nextState;

    const actionSecond =
      working.players[order[1]].pendingSkillAction ?? { type: 'SKIP' };
    const resSecond = executeSingleSkill(working, order[1], actionSecond, rng);
    working = resSecond.nextState;

    const affectedIds = Array.from(
      new Set([
        ...resFirst.record.affectedDieIds,
        ...resSecond.record.affectedDieIds,
      ])
    );

    return {
      ...working,
      phase: 'R2_SKILL_REVEAL',
      passCurtainOpen: false,
      lastSkillRecords: [resFirst.record, resSecond.record],
      skillResolutionOrder: order,
      lastAnimatedDieIds: affectedIds,
      players: {
        P1: {
          ...working.players.P1,
          pendingSkillAction: null,
        },
        P2: {
          ...working.players.P2,
          pendingSkillAction: null,
        },
      },
    };
  }

  if (state.mode === 'PASS_AND_PLAY') {
    const other: PlayerId = player === 'P1' ? 'P2' : 'P1';
    if (!nextPlayers[other].confirmed) {
      nextState = {
        ...nextState,
        activePassPlayer: other,
        passCurtainOpen: true,
        timerSecondsLeft: PHASE_DURATION_SECONDS.R2_SKILL,
        timerTotalSeconds: PHASE_DURATION_SECONDS.R2_SKILL,
      };
    }
  }

  return nextState;
}

function lockAllDiceAndEnterReveal(state: GameState): GameState {
  const lanes = cloneLanes(state.lanes);
  const roundTag = getCurrentRoundTag(state.phase);
  for (const lane of lanes) {
    for (const pid of ['P1', 'P2'] as PlayerId[]) {
      lane.slots[pid] = lane.slots[pid].map((d) =>
        d
          ? {
              ...d,
              locked: true,
              roundPlaced: d.roundPlaced ?? (d.locked ? undefined : roundTag),
            }
          : null
      ) as [DieItem | null, DieItem | null, DieItem | null];
      if (lane.suddenDeathSlot[pid]) {
        const sd = lane.suddenDeathSlot[pid]!;
        lane.suddenDeathSlot[pid] = {
          ...sd,
          locked: true,
          roundPlaced: sd.roundPlaced ?? (sd.locked ? undefined : 'SD'),
        };
      }
    }
  }

  if (state.phase === 'R1_PLACE') {
    for (const lane of lanes) {
      lane.terrainRevealed = true;
    }
    return {
      ...state,
      phase: 'R1_REVEAL',
      lanes,
      passCurtainOpen: false,
    };
  }

  if (state.phase === 'R2_PLACE') {
    return {
      ...state,
      phase: 'R2_REVEAL',
      lanes,
      passCurtainOpen: false,
    };
  }

  if (state.phase === 'R3_TURN') {
    for (const lane of lanes) {
      const p1Dice = getLaneDiceForPlayer(lane, 'P1');
      const p2Dice = getLaneDiceForPlayer(lane, 'P2');
      lane.outcome = resolveLaneOutcome(p1Dice, p2Dice, lane.terrain).outcome;
    }
    return {
      ...state,
      phase: 'FINAL_REVEAL',
      lanes,
      passCurtainOpen: false,
    };
  }

  for (const lane of lanes) {
    const p1Dice = getLaneDiceForPlayer(lane, 'P1');
    const p2Dice = getLaneDiceForPlayer(lane, 'P2');
    lane.outcome = resolveLaneOutcome(p1Dice, p2Dice, lane.terrain).outcome;
  }
  return {
    ...state,
    phase: 'SUDDEN_DEATH_REVEAL',
    lanes,
    passCurtainOpen: false,
  };
}

export function confirmPlayerTurn(
  state: GameState,
  player: PlayerId
): GameState {
  if (!isPlacementPhase(state.phase)) return state;
  const pState = state.players[player];
  if (pState.confirmed) return state;

  const required = getRequiredPlacements(state.phase);
  const placed = getPlacedCountThisRound(state, player);
  if (placed !== required) return state;

  const nextPlayers = {
    ...state.players,
    [player]: {
      ...pState,
      confirmed: true,
      rerollDone: true,
      selectedRerollIds: [],
    },
  };

  let nextState: GameState = {
    ...state,
    players: nextPlayers,
    lastRerollRecords:
      state.mode === 'PASS_AND_PLAY' ||
      state.mode === 'ONLINE' ||
      player === 'P1'
        ? state.lastRerollRecords.filter((r) => r.player !== player)
        : state.lastRerollRecords,
  };

  if (nextPlayers.P1.confirmed && nextPlayers.P2.confirmed) {
    return lockAllDiceAndEnterReveal(nextState);
  }

  if (state.mode === 'PASS_AND_PLAY') {
    const other: PlayerId = player === 'P1' ? 'P2' : 'P1';
    if (!nextPlayers[other].confirmed) {
      nextState = {
        ...nextState,
        activePassPlayer: other,
        passCurtainOpen: true,
        timerSecondsLeft: state.timerTotalSeconds,
      };
    }
  }

  return nextState;
}

export function applyTimeoutAutoFill(
  state: GameState,
  player: PlayerId,
  rng: () => number = Math.random
): GameState {
  if (state.phase === 'R2_SKILL') {
    return commitPlayerSkill(state, player, { type: 'SKIP' }, rng);
  }
  if (!isPlacementPhase(state.phase)) return state;
  let working = state;

  if (working.phase === 'R3_TURN' && !working.players[player].rerollDone) {
    working = commitR3Reroll(working, player, true, rng);
  }

  const required = getRequiredPlacements(working.phase);
  const alreadyPlaced = getPlacedCountThisRound(working, player);
  const missing = Math.max(0, required - alreadyPlaced);

  if (missing > 0) {
    const lanes = cloneLanes(working.lanes);
    const remainingHand = [...working.players[player].hand];
    const roundTag = getCurrentRoundTag(working.phase);

    for (let m = 0; m < missing && remainingHand.length > 0; m++) {
      const randIdx = Math.floor(rng() * remainingHand.length);
      const [picked] = remainingHand.splice(randIdx, 1);

      if (working.phase === 'SUDDEN_DEATH_PLACE') {
        for (const lIdx of [0, 1, 2] as LaneIndex[]) {
          if (lanes[lIdx].suddenDeathSlot[player] === null) {
            lanes[lIdx].suddenDeathSlot[player] = {
              id: picked.id,
              value: picked.value,
              locked: false,
              roundPlaced: 'SD',
            };
            break;
          }
        }
      } else {
        let placedSlot = false;
        for (const lIdx of [0, 1, 2] as LaneIndex[]) {
          for (const sIdx of [0, 1, 2] as const) {
            if (lanes[lIdx].slots[player][sIdx] === null) {
              lanes[lIdx].slots[player][sIdx] = {
                id: picked.id,
                value: picked.value,
                locked: false,
                roundPlaced: roundTag,
              };
              placedSlot = true;
              break;
            }
          }
          if (placedSlot) break;
        }
      }
    }

    working = {
      ...working,
      lanes,
      players: {
        ...working.players,
        [player]: {
          ...working.players[player],
          hand: sortHand(remainingHand),
        },
      },
    };
  }

  return confirmPlayerTurn(working, player);
}

export function advanceFromReveal(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  const resetPlayers = {
    P1: {
      ...state.players.P1,
      confirmed: false,
      rerollDone: false,
      selectedRerollIds: [],
      pendingSkillAction: null,
    },
    P2: {
      ...state.players.P2,
      confirmed: false,
      rerollDone: false,
      selectedRerollIds: [],
      pendingSkillAction: null,
    },
  };

  if (state.phase === 'R1_REVEAL') {
    return {
      ...state,
      phase: 'R2_PLACE',
      players: resetPlayers,
      activePassPlayer: 'P1',
      passCurtainOpen: state.mode === 'PASS_AND_PLAY',
      timerSecondsLeft: PHASE_DURATION_SECONDS.R2_PLACE,
      timerTotalSeconds: PHASE_DURATION_SECONDS.R2_PLACE,
      lastAnimatedDieIds: [],
    };
  }

  if (state.phase === 'R2_REVEAL') {
    return {
      ...state,
      phase: 'R2_SKILL',
      players: resetPlayers,
      activePassPlayer: 'P1',
      passCurtainOpen: state.mode === 'PASS_AND_PLAY',
      timerSecondsLeft: PHASE_DURATION_SECONDS.R2_SKILL,
      timerTotalSeconds: PHASE_DURATION_SECONDS.R2_SKILL,
      lastAnimatedDieIds: [],
    };
  }

  if (state.phase === 'R2_SKILL_REVEAL') {
    return {
      ...state,
      phase: 'R3_TURN',
      lanes: cloneLanes(state.lanes, true),
      players: resetPlayers,
      activePassPlayer: 'P1',
      passCurtainOpen: state.mode === 'PASS_AND_PLAY',
      timerSecondsLeft: PHASE_DURATION_SECONDS.R3_TURN,
      timerTotalSeconds: PHASE_DURATION_SECONDS.R3_TURN,
      lastAnimatedDieIds: [],
    };
  }

  if (state.phase === 'FINAL_REVEAL' || state.phase === 'SUDDEN_DEATH_REVEAL') {
    let p1Wins = 0;
    let p2Wins = 0;
    for (const lane of state.lanes) {
      if (lane.outcome === 'P1_WIN') p1Wins += 1;
      else if (lane.outcome === 'P2_WIN') p2Wins += 1;
    }

    if (p1Wins > p2Wins) {
      return {
        ...state,
        phase: 'GAME_OVER',
        matchWinner: 'P1',
        scoreboard: {
          ...state.scoreboard,
          p1Wins: state.scoreboard.p1Wins + 1,
        },
      };
    }

    if (p2Wins > p1Wins) {
      return {
        ...state,
        phase: 'GAME_OVER',
        matchWinner: 'P2',
        scoreboard: {
          ...state.scoreboard,
          p2Wins: state.scoreboard.p2Wins + 1,
        },
      };
    }

    if (state.phase === 'FINAL_REVEAL') {
      const p1Tenth = state.players.P1.hand[0];
      const p2Tenth = state.players.P2.hand[0];

      const sdRecords: RerollRecord[] = [];
      const p1NewVal = p1Tenth ? rollDieValue(rng) : 1;
      const p2NewVal = p2Tenth ? rollDieValue(rng) : 1;

      if (p1Tenth) {
        sdRecords.push({
          dieId: p1Tenth.id,
          player: 'P1',
          fromValue: p1Tenth.value,
          toValue: p1NewVal,
        });
      }
      if (
        p2Tenth &&
        (state.mode === 'PASS_AND_PLAY' || state.mode === 'ONLINE')
      ) {
        sdRecords.push({
          dieId: p2Tenth.id,
          player: 'P2',
          fromValue: p2Tenth.value,
          toValue: p2NewVal,
        });
      }

      const p1Rerolled: DieItem[] = p1Tenth
        ? [{ ...p1Tenth, value: p1NewVal }]
        : [];
      const p2Rerolled: DieItem[] = p2Tenth
        ? [{ ...p2Tenth, value: p2NewVal }]
        : [];

      return {
        ...state,
        phase: 'SUDDEN_DEATH_PLACE',
        wasSuddenDeath: true,
        players: {
          P1: {
            ...resetPlayers.P1,
            hand: p1Rerolled,
          },
          P2: {
            ...resetPlayers.P2,
            hand: p2Rerolled,
          },
        },
        activePassPlayer: 'P1',
        passCurtainOpen: state.mode === 'PASS_AND_PLAY',
        timerSecondsLeft: PHASE_DURATION_SECONDS.SUDDEN_DEATH_PLACE,
        timerTotalSeconds: PHASE_DURATION_SECONDS.SUDDEN_DEATH_PLACE,
        lastAnimatedDieIds: [
          ...(p1Rerolled[0] ? [p1Rerolled[0].id] : []),
          ...(p2Rerolled[0] ? [p2Rerolled[0].id] : []),
        ],
        lastRerollRecords: sdRecords,
        rerollSeq: sdRecords.length > 0 ? state.rerollSeq + 1 : state.rerollSeq,
      };
    }

    return {
      ...state,
      phase: 'GAME_OVER',
      matchWinner: 'DRAW',
      scoreboard: {
        ...state.scoreboard,
        draws: state.scoreboard.draws + 1,
      },
    };
  }

  return state;
}

export function dismissPassCurtain(state: GameState): GameState {
  if (!state.passCurtainOpen) return state;
  return {
    ...state,
    passCurtainOpen: false,
  };
}
