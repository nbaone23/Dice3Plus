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
  handDieId: string | null;
  publicTargetA: { lane: LaneIndex; publicIndex: 0 | 1 } | null;
  publicTargetB: { lane: LaneIndex; publicIndex: 0 | 1 } | null;
  destLane: LaneIndex | null;
}

export const EMPTY_SKILL_DRAFT: SkillDraftState = {
  selectedSkillId: null,
  ownBoardTarget: null,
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

    case 'SWAP_HAND_BOARD':
      if (!draft.ownBoardTarget || !draft.handDieId) return null;
      return {
        type: 'SWAP_HAND_BOARD',
        skillId: 'SWAP_HAND_BOARD',
        lane: draft.ownBoardTarget.lane,
        slot: draft.ownBoardTarget.slot,
        handDieId: draft.handDieId,
      };

    case 'COPY_PUBLIC':
      if (
        !draft.ownBoardTarget ||
        !draft.publicTargetA ||
        draft.ownBoardTarget.lane !== draft.publicTargetA.lane
      ) {
        return null;
      }
      return {
        type: 'COPY_PUBLIC',
        skillId: 'COPY_PUBLIC',
        lane: draft.ownBoardTarget.lane,
        slot: draft.ownBoardTarget.slot,
        publicIndex: draft.publicTargetA.publicIndex,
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
  if (!draft.selectedSkillId) {
    return {
      ready: false,
      headline: '⚡ 破局技能階段：請由下方 2 張暗藏技能卡揀選 1 張發動（或跳過）',
      subhint: '雙方同步暗選、一齊開技結算；若同改公共骰或地形，由目前落後方後手生效',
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
    case 'SWAP_HAND_BOARD':
      if (!draft.ownBoardTarget && !draft.handDieId) {
        return {
          ready: false,
          headline: `【${meta.icon} ${meta.name}】請點選「上方自己場上 1 粒骰」與「下方手牌 1 粒骰」`,
          subhint: '閃動金框嘅骰仔均可點選，互換後新骰會直接鎖定喺該戰線',
        };
      }
      if (draft.ownBoardTarget && !draft.handDieId) {
        const d =
          lanes[draft.ownBoardTarget.lane].slots[viewer][
            draft.ownBoardTarget.slot
          ];
        return {
          ready: false,
          headline: `已揀場上 ${d?.value ?? ''} 點 ➔ 請再點選下方「手牌中 1 粒骰」互換`,
          subhint: '點選下方手牌入面你想換上場嗰粒骰仔',
        };
      }
      return {
        ready: false,
        headline: '已揀好手牌 ➔ 請再點選上方「自己場上 1 粒已鎖定骰」互換',
        subhint: '點選上方戰場你想換走嗰粒自己嘅骰仔',
      };

    case 'COPY_PUBLIC':
      if (!draft.ownBoardTarget) {
        return {
          ready: false,
          headline: `【${meta.icon} ${meta.name}】第 1 步：請點選上方「自己場上 1 粒骰」`,
          subhint: '揀選你想改點數嗰粒自己嘅場上私骰',
        };
      }
      return {
        ready: false,
        headline: `【${meta.icon} ${meta.name}】第 2 步：請點選「同一條戰線其中 1 粒白底公共骰」`,
        subhint: '你剛揀嘅私骰會直接複製該粒公共骰嘅點數',
      };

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
        subhint: '點擊閃動綠／金框嘅目標戰線空格即可完成指定',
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
