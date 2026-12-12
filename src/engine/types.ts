export type DieValue = 1 | 2 | 3 | 4 | 5 | 6;
export type PlayerId = 'P1' | 'P2';
export type GameMode = 'AI_EASY' | 'AI_STRATEGY' | 'PASS_AND_PLAY' | 'ONLINE';
export type LaneIndex = 0 | 1 | 2;

export type TerrainId =
  | 'NORMAL'
  | 'REVERSED_VALLEY' // 顛倒谷
  | 'THREE_IS_KING'   // 三條為王
  | 'HEAVY_FORTRESS'  // 重裝堡壘 (>= 23)
  | 'LIGHT_ALTAR'     // 輕羽祭壇 (<= 12)
  | 'SUM_SHOWDOWN'    // 總和對決
  | 'ODD_ZONE'        // 單數特區
  | 'EVEN_ZONE'       // 雙數特區
  | 'WILD_ONES';      // 一生萬物

export interface TerrainMeta {
  id: TerrainId;
  name: string;
  shortRule: string;
  fullDescription: string;
  icon: string;
  badgeStyle: string;
}

export type SkillId =
  | 'SWAP_PUBLIC_HAND'     // 🔄 偷龍轉鳳：場上 1 粒公共骰 ↔ 自己 1 粒手牌互換
  | 'SWAP_ENEMY_SAME_LANE' // 🔁 移花接木：同線自己 1 粒私骰 ↔ 對手 1 粒私骰互換
  | 'MOVE_OWN_DIE'         // 🏃 調兵遣將：自己 1 粒場骰搬去另一條空位戰線
  | 'REROLL_PUBLIC'        // 🎲 命運重擲：重擲場上 1 粒公共骰
  | 'SWAP_PUBLIC'          // 🔀 雙線換日：互換兩條戰線各 1 粒公共骰
  | 'SHUFFLE_TERRAIN';     // 🌪️ 地貌洗牌：將特殊地形換成另一款特殊地形

export interface SkillMeta {
  id: SkillId;
  name: string;
  icon: string;
  shortDesc: string;
  fullDesc: string;
  stepHint: string;
  badgeClass: string;
}

export type SkillAction =
  | { type: 'SKIP' }
  | {
      type: 'SWAP_PUBLIC_HAND';
      skillId: 'SWAP_PUBLIC_HAND';
      lane: LaneIndex;
      publicIndex: 0 | 1;
      handDieId: string;
    }
  | {
      type: 'SWAP_ENEMY_SAME_LANE';
      skillId: 'SWAP_ENEMY_SAME_LANE';
      lane: LaneIndex;
      ownSlot: 0 | 1 | 2;
      enemySlot: 0 | 1 | 2;
    }
  | {
      type: 'MOVE_OWN_DIE';
      skillId: 'MOVE_OWN_DIE';
      fromLane: LaneIndex;
      fromSlot: 0 | 1 | 2;
      toLane: LaneIndex;
    }
  | {
      type: 'REROLL_PUBLIC';
      skillId: 'REROLL_PUBLIC';
      lane: LaneIndex;
      publicIndex: 0 | 1;
    }
  | {
      type: 'SWAP_PUBLIC';
      skillId: 'SWAP_PUBLIC';
      laneA: LaneIndex;
      publicIndexA: 0 | 1;
      laneB: LaneIndex;
      publicIndexB: 0 | 1;
    }
  | {
      type: 'SHUFFLE_TERRAIN';
      skillId: 'SHUFFLE_TERRAIN';
    };

export interface SkillResolutionRecord {
  player: PlayerId;
  playerName: string;
  skipped: boolean;
  skillId?: SkillId;
  summaryText: string;
  affectedDieIds: string[];
  affectedLanes: LaneIndex[];
}

export interface DieItem {
  id: string;
  value: DieValue;
  locked?: boolean;
  roundPlaced?: 1 | 2 | 3 | 'SD';
  skillModified?: boolean;
}

export enum HandRank {
  INVALID = 0,         // 無效牌型（0 粒有效骰）
  HIGH_CARD = 1,       // ★ 散牌
  ONE_PAIR = 2,        // ★★ 1 對
  TWO_PAIR = 3,        // ★★★ 2 對
  THREE_OF_A_KIND = 4, // ★★★★ 3 條
  STRAIGHT = 5,        // ★★★★★ 順子
  FULL_HOUSE = 6,      // ★★★★★★ 葫蘆
  FOUR_OF_A_KIND = 7,  // ★★★★★★★ 4 條
  FIVE_OF_A_KIND = 8,  // ★★★★★★★★ 5 條
}

export interface EvaluatedHand {
  rank: HandRank;
  baseStars: number;
  effectiveStars: number;
  rankName: string;
  detailLabel: string;
  primaryValue: number;
  secondaryValue: number;
  validDiceSum: number;
  rawDiceSum: number;
  totalDiceCount: number;
  validDieIds: string[];
  invalidDieIds: string[];
  wildResolutions: Record<string, DieValue>;
  chosenDieIds: string[];
  droppedDieIds: string[];
  terrainHint?: string;
  thresholdTriggered?: boolean;
}

export type LaneOutcome = 'P1_WIN' | 'P2_WIN' | 'TIE';

export interface LaneState {
  index: LaneIndex;
  title: string;
  publicDice: [DieItem, DieItem];
  terrain: TerrainId;
  isMystery: boolean;
  terrainRevealed: boolean;
  slots: Record<PlayerId, [DieItem | null, DieItem | null, DieItem | null]>;
  suddenDeathSlot: Record<PlayerId, DieItem | null>;
  outcome: LaneOutcome | null;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  hand: DieItem[];
  confirmed: boolean;
  rerollDone: boolean;
  selectedRerollIds: string[];
  skills: SkillId[];
  usedSkillId: SkillId | null;
  pendingSkillAction: SkillAction | null;
}

export type TurnPhase =
  | 'R1_PLACE'
  | 'R1_REVEAL'
  | 'R2_PLACE'
  | 'R2_REVEAL'
  | 'R2_SKILL'
  | 'R2_SKILL_REVEAL'
  | 'R3_TURN'
  | 'FINAL_REVEAL'
  | 'SUDDEN_DEATH_PLACE'
  | 'SUDDEN_DEATH_REVEAL'
  | 'GAME_OVER';

export interface Scoreboard {
  p1Wins: number;
  p2Wins: number;
  draws: number;
}

export interface RerollRecord {
  dieId: string;
  player: PlayerId;
  fromValue: DieValue;
  toValue: DieValue;
}

export interface GameState {
  mode: GameMode;
  phase: TurnPhase;
  lanes: [LaneState, LaneState, LaneState];
  players: Record<PlayerId, PlayerState>;
  activePassPlayer: PlayerId;
  passCurtainOpen: boolean;
  timerSecondsLeft: number;
  timerTotalSeconds: number;
  timerPaused: boolean;
  untimedMode: boolean;
  matchWinner: 'P1' | 'P2' | 'DRAW' | null;
  wasSuddenDeath: boolean;
  scoreboard: Scoreboard;
  lastAnimatedDieIds: string[];
  lastRerollRecords: RerollRecord[];
  rerollSeq: number;
  lastSkillRecords: SkillResolutionRecord[];
  skillResolutionOrder: [PlayerId, PlayerId] | null;
}
