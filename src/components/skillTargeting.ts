import { SKILL_META } from '../engine/skills';
import {
  LaneIndex,
  LaneState,
  PlayerId,
  SkillAction,
  SkillId,
} from '../engine/types';

export interface SkillDraftState {
  selectedSkillId: SkillId | null;
  ownBoardTarget: { lane: LaneIndex; slot: 0 | 1 | 2 } | null;
  enemyBoardTarget: { lane: LaneIndex; slot: 0 | 1 | 2 } | null;
  handDieId: string | null;
  publicTargetA: { lane: LaneIndex; publicIndex: 0 | 1 } | null;
  publicTargetB: { lane: LaneIndex; publicIndex: 0 | 1 } | null;
  destLane: LaneIndex | null;
}

export const EMPTY_SKILL_DRAFT: SkillDraftState = {
  selectedSkillId: null,
  ownBoardTarget: null,
  enemyBoardTarget: null,
  handDieId: null,
  publicTargetA: null,
  publicTargetB: null,
  destLane: null,
};

export function buildReadySkillAction(
  draft: SkillDraftState
): SkillAction | null {
  if (!draft.selectedSkillId) return null;

  switch (draft.selectedSkillId) {
    case 'SHUFFLE_TERRAIN':
      return {
        type: 'SHUFFLE_TERRAIN',
        skillId: 'SHUFFLE_TERRAIN',
      };

    case 'REROLL_PUBLIC':
      if (!draft.publicTargetA) return null;
      return {
        type: 'REROLL_PUBLIC',
        skillId: 'REROLL_PUBLIC',
        lane: draft.publicTargetA.lane,
        publicIndex: draft.publicTargetA.publicIndex,
      };

    case 'SWAP_PUBLIC':
      if (
        !draft.publicTargetA ||
        !draft.publicTargetB ||
        draft.publicTargetA.lane === draft.publicTargetB.lane
      ) {
        return null;
      }
      return {
        type: 'SWAP_PUBLIC',
        skillId: 'SWAP_PUBLIC',
        laneA: draft.publicTargetA.lane,
        publicIndexA: draft.publicTargetA.publicIndex,
        laneB: draft.publicTargetB.lane,
        publicIndexB: draft.publicTargetB.publicIndex,
      };

    case 'SWAP_PUBLIC_HAND':
      if (!draft.publicTargetA || !draft.handDieId) return null;
      return {
        type: 'SWAP_PUBLIC_HAND',
        skillId: 'SWAP_PUBLIC_HAND',
        lane: draft.publicTargetA.lane,
        publicIndex: draft.publicTargetA.publicIndex,
        handDieId: draft.handDieId,
      };

    case 'SWAP_ENEMY_SAME_LANE':
      if (
        !draft.ownBoardTarget ||
        !draft.enemyBoardTarget ||
        draft.ownBoardTarget.lane !== draft.enemyBoardTarget.lane
      ) {
        return null;
      }
      return {
        type: 'SWAP_ENEMY_SAME_LANE',
        skillId: 'SWAP_ENEMY_SAME_LANE',
        lane: draft.ownBoardTarget.lane,
        ownSlot: draft.ownBoardTarget.slot,
        enemySlot: draft.enemyBoardTarget.slot,
      };

    case 'MOVE_OWN_DIE':
      if (
        !draft.ownBoardTarget ||
        draft.destLane === null ||
        draft.ownBoardTarget.lane === draft.destLane
      ) {
        return null;
      }
      return {
        type: 'MOVE_OWN_DIE',
        skillId: 'MOVE_OWN_DIE',
        fromLane: draft.ownBoardTarget.lane,
        fromSlot: draft.ownBoardTarget.slot,
        toLane: draft.destLane,
      };
  }
}

export function getSkillDraftStatusText(
  draft: SkillDraftState,
  lanes: [LaneState, LaneState, LaneState],
  viewer: PlayerId
): { ready: boolean; headline: string; subhint: string } {
  const opponent: PlayerId = viewer === 'P1' ? 'P2' : 'P1';

  if (!draft.selectedSkillId) {
    return {
      ready: false,
      headline: '⚡ 破局技能階段：請由下方 2 張暗藏技能卡揀選 1 張發動（或跳過）',
      subhint: '雙方同步暗選、一齊開技結算；若撞目標則由目前落後方後手生效',
    };
  }

  const meta = SKILL_META[draft.selectedSkillId];
  const readyAction = buildReadySkillAction(draft);
  if (readyAction) {
    return {
      ready: true,
      headline: `✅ 【${meta.icon} ${meta.name}】目標已鎖定！請按下方「✓ 確認發動技能」`,
      subhint: '確認前仍可重新點選其他目標或切換另一張技能卡',
    };
  }

  switch (draft.selectedSkillId) {
    case 'SWAP_PUBLIC_HAND':
      if (!draft.publicTargetA && !draft.handDieId) {
        return {
          ready: false,
          headline: `【${meta.icon} ${meta.name}】請點選「上方任意 1 粒白底公共骰」與「下方手牌 1 粒骰」`,
          subhint: '互換後公共骰會收歸你手牌（R3 可用），手牌嗰粒則變成新公共骰！',
        };
      }
      if (draft.publicTargetA && !draft.handDieId) {
        const pub =
          lanes[draft.publicTargetA.lane].publicDice[
            draft.publicTargetA.publicIndex
          ];
        return {
          ready: false,
          headline: `已揀公共骰 ${pub.value} 點 ➔ 請再點選下方「手牌中 1 粒骰」互換`,
          subhint: '點選下方手牌入面你想放上去做公共骰嗰粒骰仔',
        };
      }
      return {
        ready: false,
        headline: '已揀好手牌 ➔ 請再點選上方「任意 1 粒白底公共骰」互換',
        subhint: '三條戰線共 6 粒白底公共骰均可點選互換',
      };

    case 'SWAP_ENEMY_SAME_LANE':
      if (!draft.ownBoardTarget && !draft.enemyBoardTarget) {
        return {
          ready: false,
          headline: `【${meta.icon} ${meta.name}】請喺雙方都有落骰嘅戰線，點選「自己 1 粒骰」與「對手 1 粒骰」`,
          subhint: '只限同一條戰線內敵我互換；閃動金框嘅場上私骰均可點選',
        };
      }
      if (draft.ownBoardTarget && !draft.enemyBoardTarget) {
        const ownD =
          lanes[draft.ownBoardTarget.lane].slots[viewer][
            draft.ownBoardTarget.slot
          ];
        return {
          ready: false,
          headline: `已揀自己 ${ownD?.value ?? ''} 點 ➔ 請再點選「同一戰線上方對手嘅 1 粒骰」互換`,
          subhint: '直接點選該戰線上方對手閃動金框嘅私骰即可換走！',
        };
      }
      {
        const oppD =
          draft.enemyBoardTarget &&
          lanes[draft.enemyBoardTarget.lane].slots[opponent][
            draft.enemyBoardTarget.slot
          ];
        return {
          ready: false,
          headline: `已揀對手 ${oppD?.value ?? ''} 點 ➔ 請再點選「同一戰線下方自己嘅 1 粒骰」互換`,
          subhint: '點選該戰線下方你自己閃動金框嘅私骰即可完成配對',
        };
      }

    case 'MOVE_OWN_DIE':
      if (!draft.ownBoardTarget) {
        return {
          ready: false,
          headline: `【${meta.icon} ${meta.name}】第 1 步：請點選上方「自己場上 1 粒想搬走嘅骰」`,
          subhint: '可將該粒骰搬去另一條仲有空位嘅戰線',
        };
      }
      return {
        ready: false,
        headline: `【${meta.icon} ${meta.name}】第 2 步：請點選「另一條有空位嘅戰線」調入`,
        subhint: '點擊閃動金框嘅目標戰線空格即可完成指定',
      };

    case 'REROLL_PUBLIC':
      return {
        ready: false,
        headline: `【${meta.icon} ${meta.name}】請點選場上任意「1 粒白底公共骰」重新擲點`,
        subhint: '三條戰線共 6 粒公共骰均可揀選',
      };

    case 'SWAP_PUBLIC':
      if (!draft.publicTargetA) {
        return {
          ready: false,
          headline: `【${meta.icon} ${meta.name}】第 1 步：請點選第 1 粒「白底公共骰」`,
          subhint: '揀選兩條唔同戰線各 1 粒公共骰互換位置',
        };
      }
      return {
        ready: false,
        headline: `【${meta.icon} ${meta.name}】第 2 步：請點選「另一條戰線嘅 1 粒白底公共骰」互換`,
        subhint: '點選已揀中嘅骰仔可取消重揀',
      };

    case 'SHUFFLE_TERRAIN':
      return {
        ready: true,
        headline: `✅ 【${meta.icon} ${meta.name}】直接按下方「✓ 確認發動技能」即可洗牌換新地形`,
        subhint: '系統會將目前特殊地形換成另一款唔同嘅特殊地形',
      };
  }
}
