import { resolveLaneOutcome, SPECIAL_TERRAIN_POOL, TERRAIN_META } from './terrains';
import {
  DieItem,
  DieValue,
  GameState,
  LaneIndex,
  LaneState,
  PlayerId,
  SkillAction,
  SkillId,
  SkillMeta,
  SkillResolutionRecord,
} from './types';

export const ALL_SKILL_IDS: SkillId[] = [
  'SWAP_PUBLIC_HAND',
  'SWAP_ENEMY_SAME_LANE',
  'MOVE_OWN_DIE',
  'REROLL_PUBLIC',
  'SWAP_PUBLIC',
  'SHUFFLE_TERRAIN',
];

export const SKILL_META: Record<SkillId, SkillMeta> = {
  SWAP_PUBLIC_HAND: {
    id: 'SWAP_PUBLIC_HAND',
    name: '偷龍轉鳳',
    icon: '🔄',
    shortDesc: '場上 1 粒公共骰 ↔ 自己 1 粒手牌互換',
    fullDesc: '揀選場上任意 1 粒白底公共骰，與自己手牌中 1 粒骰仔互換位置！',
    stepHint: '請點選「上方任意 1 粒白底公共骰」與「下方手牌 1 粒骰」互換',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  SWAP_ENEMY_SAME_LANE: {
    id: 'SWAP_ENEMY_SAME_LANE',
    name: '移花接木',
    icon: '🔁',
    shortDesc: '同線自己 1 粒私骰 ↔ 對手 1 粒私骰互換',
    fullDesc: '喺同一條戰線上，將自己 1 粒已鎖定私骰與對手 1 粒已鎖定私骰直接互換！',
    stepHint: '請喺雙方都有落骰嘅戰線，點選「自己 1 粒場骰」與「同線對手 1 粒場骰」互換',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  MOVE_OWN_DIE: {
    id: 'MOVE_OWN_DIE',
    name: '調兵遣將',
    icon: '🏃',
    shortDesc: '自己 1 粒場骰搬去另一條空位線',
    fullDesc: '將自己場上 1 粒已鎖定私骰，搬移至另一條仍有空位嘅戰線。',
    stepHint: '請點選「自己場上 1 粒骰」，再點選「另一條有空位嘅戰線」搬過去',
    badgeClass: 'bg-indigo-50 text-indigo-900 border-indigo-300',
  },
  REROLL_PUBLIC: {
    id: 'REROLL_PUBLIC',
    name: '命運重擲',
    icon: '🎲',
    shortDesc: '揀場上 1 粒公共骰重新擲一次',
    fullDesc: '揀選場上任意 1 粒白底公共骰重新隨機擲點（1–6），拆散對手大牌或搏奇蹟。',
    stepHint: '請直接點選場上任意「1 粒白底公共骰」進行重擲',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
  },
  SWAP_PUBLIC: {
    id: 'SWAP_PUBLIC',
    name: '雙線換日',
    icon: '🔀',
    shortDesc: '互換兩條戰線各 1 粒公共骰',
    fullDesc: '揀選兩條唔同戰線各 1 粒白底公共骰互換位置，同時改寫兩路牌型結構。',
    stepHint: '請依序點選「兩條唔同戰線各 1 粒白底公共骰」互換位置',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  SHUFFLE_TERRAIN: {
    id: 'SHUFFLE_TERRAIN',
    name: '地貌洗牌',
    icon: '🌪️',
    shortDesc: '將特殊地形換成另一款新地形',
    fullDesc: '將場上目前嘅特殊地形重新隨機洗牌，換成另一款唔同嘅特殊地形規則。',
    stepHint: '無需揀目標！直接按「確認發動技能」即可將特殊地形洗牌換新',
    badgeClass: 'bg-teal-50 text-teal-900 border-teal-300',
  },
};

const SHORT_LANE: Record<LaneIndex, string> = {
  0: '左路',
  1: '中路',
  2: '右路',
};

function rollFace(rng: () => number): DieValue {
  const n = Math.floor(rng() * 6) + 1;
  return Math.max(1, Math.min(6, n)) as DieValue;
}

function sortDice(hand: DieItem[]): DieItem[] {
  return [...hand].sort((a, b) =>
    a.value !== b.value ? a.value - b.value : a.id.localeCompare(b.id)
  );
}

function cloneLanesForSkill(
  lanes: [LaneState, LaneState, LaneState]
): [LaneState, LaneState, LaneState] {
  return lanes.map((lane) => ({
    ...lane,
    publicDice: [
      { ...lane.publicDice[0] },
      { ...lane.publicDice[1] },
    ] as [DieItem, DieItem],
    slots: {
      P1: lane.slots.P1.map((d) => (d ? { ...d } : null)) as [
        DieItem | null,
        DieItem | null,
        DieItem | null
      ],
      P2: lane.slots.P2.map((d) => (d ? { ...d } : null)) as [
        DieItem | null,
        DieItem | null,
        DieItem | null
      ],
    },
    suddenDeathSlot: {
      P1: lane.suddenDeathSlot.P1 ? { ...lane.suddenDeathSlot.P1 } : null,
      P2: lane.suddenDeathSlot.P2 ? { ...lane.suddenDeathSlot.P2 } : null,
    },
  })) as [LaneState, LaneState, LaneState];
}

export function drawInitialSkills(
  rng: () => number = Math.random
): [SkillId, SkillId] {
  const pool = [...ALL_SKILL_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return [pool[0], pool[1]];
}

export function validateSkillAction(
  state: GameState,
  player: PlayerId,
  action: SkillAction
): boolean {
  if (action.type === 'SKIP') return true;
  const pState = state.players[player];
  if (!pState.skills.includes(action.skillId)) return false;
  const opponent: PlayerId = player === 'P1' ? 'P2' : 'P1';

  switch (action.type) {
    case 'SWAP_PUBLIC_HAND': {
      const pubDie = state.lanes[action.lane]?.publicDice?.[action.publicIndex];
      const handDie = pState.hand.find((d) => d.id === action.handDieId);
      return Boolean(pubDie && handDie);
    }
    case 'SWAP_ENEMY_SAME_LANE': {
      const ownDie = state.lanes[action.lane]?.slots[player]?.[action.ownSlot];
      const enemyDie =
        state.lanes[action.lane]?.slots[opponent]?.[action.enemySlot];
      return Boolean(ownDie && enemyDie);
    }
    case 'MOVE_OWN_DIE': {
      if (action.fromLane === action.toLane) return false;
      const srcDie =
        state.lanes[action.fromLane]?.slots[player]?.[action.fromSlot];
      const dstHasEmpty = state.lanes[action.toLane]?.slots[player]?.some(
        (d) => d === null
      );
      return Boolean(srcDie && dstHasEmpty);
    }
    case 'REROLL_PUBLIC': {
      return Boolean(
        state.lanes[action.lane]?.publicDice?.[action.publicIndex]
      );
    }
    case 'SWAP_PUBLIC': {
      if (action.laneA === action.laneB) return false;
      return Boolean(
        state.lanes[action.laneA]?.publicDice?.[action.publicIndexA] &&
          state.lanes[action.laneB]?.publicDice?.[action.publicIndexB]
      );
    }
    case 'SHUFFLE_TERRAIN': {
      return state.lanes.some((l) => l.terrain !== 'NORMAL' || l.isMystery);
    }
  }
}

export function enumerateLegalSkillActions(
  state: GameState,
  player: PlayerId
): SkillAction[] {
  const actions: SkillAction[] = [{ type: 'SKIP' }];
  const held = state.players[player].skills;
  const opponent: PlayerId = player === 'P1' ? 'P2' : 'P1';

  for (const skillId of held) {
    if (skillId === 'SWAP_PUBLIC_HAND') {
      for (const lIdx of [0, 1, 2] as LaneIndex[]) {
        for (const pIdx of [0, 1] as const) {
          for (const hDie of state.players[player].hand) {
            actions.push({
              type: 'SWAP_PUBLIC_HAND',
              skillId: 'SWAP_PUBLIC_HAND',
              lane: lIdx,
              publicIndex: pIdx,
              handDieId: hDie.id,
            });
          }
        }
      }
    } else if (skillId === 'SWAP_ENEMY_SAME_LANE') {
      for (const lIdx of [0, 1, 2] as LaneIndex[]) {
        for (const ownSlot of [0, 1, 2] as const) {
          if (!state.lanes[lIdx].slots[player][ownSlot]) continue;
          for (const enemySlot of [0, 1, 2] as const) {
            if (!state.lanes[lIdx].slots[opponent][enemySlot]) continue;
            actions.push({
              type: 'SWAP_ENEMY_SAME_LANE',
              skillId: 'SWAP_ENEMY_SAME_LANE',
              lane: lIdx,
              ownSlot,
              enemySlot,
            });
          }
        }
      }
    } else if (skillId === 'MOVE_OWN_DIE') {
      for (const fromLane of [0, 1, 2] as LaneIndex[]) {
        for (const fromSlot of [0, 1, 2] as const) {
          if (!state.lanes[fromLane].slots[player][fromSlot]) continue;
          for (const toLane of [0, 1, 2] as LaneIndex[]) {
            if (fromLane === toLane) continue;
            if (state.lanes[toLane].slots[player].some((d) => d === null)) {
              actions.push({
                type: 'MOVE_OWN_DIE',
                skillId: 'MOVE_OWN_DIE',
                fromLane,
                fromSlot,
                toLane,
              });
            }
          }
        }
      }
    } else if (skillId === 'REROLL_PUBLIC') {
      for (const lIdx of [0, 1, 2] as LaneIndex[]) {
        for (const pIdx of [0, 1] as const) {
          actions.push({
            type: 'REROLL_PUBLIC',
            skillId: 'REROLL_PUBLIC',
            lane: lIdx,
            publicIndex: pIdx,
          });
        }
      }
    } else if (skillId === 'SWAP_PUBLIC') {
      for (const laneA of [0, 1, 2] as LaneIndex[]) {
        for (const laneB of [0, 1, 2] as LaneIndex[]) {
          if (laneA >= laneB) continue;
          for (const publicIndexA of [0, 1] as const) {
            for (const publicIndexB of [0, 1] as const) {
              actions.push({
                type: 'SWAP_PUBLIC',
                skillId: 'SWAP_PUBLIC',
                laneA,
                publicIndexA,
                laneB,
                publicIndexB,
              });
            }
          }
        }
      }
    } else if (skillId === 'SHUFFLE_TERRAIN') {
      actions.push({
        type: 'SHUFFLE_TERRAIN',
        skillId: 'SHUFFLE_TERRAIN',
      });
    }
  }

  return actions;
}

export function computeR2SkillOrder(
  state: GameState,
  rng: () => number = Math.random
): [PlayerId, PlayerId] {
  let p1Lead = 0;
  let p2Lead = 0;

  for (const lane of state.lanes) {
    const p1Dice = [
      ...lane.publicDice,
      ...lane.slots.P1.filter((d): d is DieItem => d !== null),
    ];
    const p2Dice = [
      ...lane.publicDice,
      ...lane.slots.P2.filter((d): d is DieItem => d !== null),
    ];
    const res = resolveLaneOutcome(p1Dice, p2Dice, lane.terrain);
    if (res.outcome === 'P1_WIN') p1Lead += 1;
    else if (res.outcome === 'P2_WIN') p2Lead += 1;
  }

  if (p1Lead > p2Lead) {
    return ['P1', 'P2'];
  }
  if (p2Lead > p1Lead) {
    return ['P2', 'P1'];
  }
  return rng() < 0.5 ? ['P1', 'P2'] : ['P2', 'P1'];
}

export function executeSingleSkill(
  state: GameState,
  player: PlayerId,
  action: SkillAction,
  rng: () => number = Math.random
): { nextState: GameState; record: SkillResolutionRecord } {
  const pState = state.players[player];
  const opponent: PlayerId = player === 'P1' ? 'P2' : 'P1';

  if (action.type === 'SKIP') {
    return {
      nextState: state,
      record: {
        player,
        playerName: pState.name,
        skipped: true,
        summaryText: '保留實力（跳過未發動技能）',
        affectedDieIds: [],
        affectedLanes: [],
      },
    };
  }

  if (!validateSkillAction(state, player, action)) {
    const meta = SKILL_META[action.skillId];
    return {
      nextState: {
        ...state,
        players: {
          ...state.players,
          [player]: {
            ...pState,
            usedSkillId: action.skillId,
          },
        },
      },
      record: {
        player,
        playerName: pState.name,
        skipped: false,
        skillId: action.skillId,
        summaryText: `發動【${meta.icon} ${meta.name}】落空（目標已被對手調走！）`,
        affectedDieIds: [],
        affectedLanes: [],
      },
    };
  }

  const lanes = cloneLanesForSkill(state.lanes);

  switch (action.type) {
    case 'SWAP_PUBLIC_HAND': {
      const pubDie = lanes[action.lane].publicDice[action.publicIndex];
      const handDie = pState.hand.find((d) => d.id === action.handDieId)!;

      const nextPubDie: DieItem = {
        id: handDie.id,
        value: handDie.value,
        locked: true,
        skillModified: true,
      };
      lanes[action.lane].publicDice[action.publicIndex] = nextPubDie;

      const nextHand = sortDice([
        ...pState.hand.filter((d) => d.id !== handDie.id),
        { id: pubDie.id, value: pubDie.value },
      ]);

      return {
        nextState: {
          ...state,
          lanes,
          players: {
            ...state.players,
            [player]: {
              ...pState,
              hand: nextHand,
              usedSkillId: 'SWAP_PUBLIC_HAND',
            },
          },
        },
        record: {
          player,
          playerName: pState.name,
          skipped: false,
          skillId: 'SWAP_PUBLIC_HAND',
          summaryText: `發動【🔄 偷龍轉鳳】：以手牌 ${handDie.value} 點換走${SHORT_LANE[action.lane]}公共骰 ${pubDie.value} 點`,
          affectedDieIds: [nextPubDie.id],
          affectedLanes: [action.lane],
        },
      };
    }

    case 'SWAP_ENEMY_SAME_LANE': {
      const ownDie = lanes[action.lane].slots[player][action.ownSlot]!;
      const enemyDie = lanes[action.lane].slots[opponent][action.enemySlot]!;

      const nextOwnSlotDie: DieItem = {
        ...enemyDie,
        locked: true,
        skillModified: true,
      };
      const nextEnemySlotDie: DieItem = {
        ...ownDie,
        locked: true,
        skillModified: true,
      };

      lanes[action.lane].slots[player][action.ownSlot] = nextOwnSlotDie;
      lanes[action.lane].slots[opponent][action.enemySlot] = nextEnemySlotDie;

      return {
        nextState: {
          ...state,
          lanes,
          players: {
            ...state.players,
            [player]: {
              ...pState,
              usedSkillId: 'SWAP_ENEMY_SAME_LANE',
            },
          },
        },
        record: {
          player,
          playerName: pState.name,
          skipped: false,
          skillId: 'SWAP_ENEMY_SAME_LANE',
          summaryText: `發動【🔁 移花接木】：${SHORT_LANE[action.lane]}以 ${ownDie.value} 點換走對手 ${enemyDie.value} 點！`,
          affectedDieIds: [nextOwnSlotDie.id, nextEnemySlotDie.id],
          affectedLanes: [action.lane],
        },
      };
    }

    case 'MOVE_OWN_DIE': {
      const srcDie = lanes[action.fromLane].slots[player][action.fromSlot]!;
      const emptyIdx = lanes[action.toLane].slots[player].findIndex(
        (d) => d === null
      ) as 0 | 1 | 2;
      const movedDie: DieItem = {
        ...srcDie,
        skillModified: true,
      };
      lanes[action.fromLane].slots[player][action.fromSlot] = null;
      lanes[action.toLane].slots[player][emptyIdx] = movedDie;

      return {
        nextState: {
          ...state,
          lanes,
          players: {
            ...state.players,
            [player]: {
              ...pState,
              usedSkillId: 'MOVE_OWN_DIE',
            },
          },
        },
        record: {
          player,
          playerName: pState.name,
          skipped: false,
          skillId: 'MOVE_OWN_DIE',
          summaryText: `發動【🏃 調兵遣將】：將 ${movedDie.value} 點由${SHORT_LANE[action.fromLane]}調往${SHORT_LANE[action.toLane]}`,
          affectedDieIds: [movedDie.id],
          affectedLanes: [action.fromLane, action.toLane],
        },
      };
    }

    case 'REROLL_PUBLIC': {
      const pubDie = lanes[action.lane].publicDice[action.publicIndex];
      const oldVal = pubDie.value;
      const newVal = rollFace(rng);
      const rerolledPub: DieItem = {
        ...pubDie,
        value: newVal,
        skillModified: true,
      };
      lanes[action.lane].publicDice[action.publicIndex] = rerolledPub;

      return {
        nextState: {
          ...state,
          lanes,
          players: {
            ...state.players,
            [player]: {
              ...pState,
              usedSkillId: 'REROLL_PUBLIC',
            },
          },
        },
        record: {
          player,
          playerName: pState.name,
          skipped: false,
          skillId: 'REROLL_PUBLIC',
          summaryText: `發動【🎲 命運重擲】：${SHORT_LANE[action.lane]}公共骰 ${oldVal}➔${newVal} 點`,
          affectedDieIds: [rerolledPub.id],
          affectedLanes: [action.lane],
        },
      };
    }

    case 'SWAP_PUBLIC': {
      const pubA = lanes[action.laneA].publicDice[action.publicIndexA];
      const pubB = lanes[action.laneB].publicDice[action.publicIndexB];
      const nextPubB: DieItem = { ...pubA, skillModified: true };
      const nextPubA: DieItem = { ...pubB, skillModified: true };
      lanes[action.laneA].publicDice[action.publicIndexA] = nextPubA;
      lanes[action.laneB].publicDice[action.publicIndexB] = nextPubB;

      return {
        nextState: {
          ...state,
          lanes,
          players: {
            ...state.players,
            [player]: {
              ...pState,
              usedSkillId: 'SWAP_PUBLIC',
            },
          },
        },
        record: {
          player,
          playerName: pState.name,
          skipped: false,
          skillId: 'SWAP_PUBLIC',
          summaryText: `發動【🔀 雙線換日】：互換${SHORT_LANE[action.laneA]} (${pubA.value}點) 與${SHORT_LANE[action.laneB]} (${pubB.value}點) 公共骰`,
          affectedDieIds: [nextPubA.id, nextPubB.id],
          affectedLanes: [action.laneA, action.laneB],
        },
      };
    }

    case 'SHUFFLE_TERRAIN': {
      const targetLane =
        lanes.find((l) => l.terrain !== 'NORMAL') ??
        lanes.find((l) => l.isMystery) ??
        lanes[1];
      const oldTerrain = targetLane.terrain;
      const oldMeta = TERRAIN_META[oldTerrain];
      const candidates = SPECIAL_TERRAIN_POOL.filter((t) => t !== oldTerrain);
      const nextTerrain =
        candidates[Math.floor(rng() * candidates.length)] ??
        SPECIAL_TERRAIN_POOL[0];
      const nextMeta = TERRAIN_META[nextTerrain];
      targetLane.terrain = nextTerrain;
      targetLane.terrainRevealed = true;
      targetLane.isMystery = true;

      return {
        nextState: {
          ...state,
          lanes,
          players: {
            ...state.players,
            [player]: {
              ...pState,
              usedSkillId: 'SHUFFLE_TERRAIN',
            },
          },
        },
        record: {
          player,
          playerName: pState.name,
          skipped: false,
          skillId: 'SHUFFLE_TERRAIN',
          summaryText: `發動【🌪️ 地貌洗牌】：${SHORT_LANE[targetLane.index]}地形由「${oldMeta.name}」變為「${nextMeta.icon} ${nextMeta.name}」`,
          affectedDieIds: [],
          affectedLanes: [targetLane.index],
        },
      };
    }
  }
}
