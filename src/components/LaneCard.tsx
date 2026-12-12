import React from 'react';
import { getCurrentRoundTag, getLaneDiceForPlayer } from '../engine/gameMachine';
import { evaluateBestHandForLane, TERRAIN_META } from '../engine/terrains';
import {
  DieItem,
  EvaluatedHand,
  HandRank,
  LaneIndex,
  LaneState,
  PlayerId,
  TerrainId,
  TurnPhase,
} from '../engine/types';
import { DieView } from './DieView';
import { SkillDraftState } from './skillTargeting';

export interface DragOrigin {
  source: 'HAND' | 'BOARD';
  die: DieItem;
  fromLane?: LaneIndex;
  fromSlot?: 0 | 1 | 2 | 'SD';
}

interface LaneCardProps {
  lane: LaneState;
  phase: TurnPhase;
  viewer: PlayerId;
  viewerName: string;
  opponentName: string;
  wasSuddenDeath: boolean;
  canInteract: boolean;
  canSelectSkillTargets: boolean;
  skillDraft: SkillDraftState;
  hasSelectedHandDie: boolean;
  dragOrigin: DragOrigin | null;
  hoverTarget: { lane: LaneIndex; slot?: 0 | 1 | 2 | 'SD' } | null;
  lastAnimatedDieIds: string[];
  showOutcomeBadge: boolean;
  revealedOpponentDieIds?: string[];
  activePlacingDieId?: string | null;
  mysteryTerrainFlipped?: boolean;
  onLaneClick: (laneIndex: LaneIndex) => void;
  onSlotClick: (laneIndex: LaneIndex, slotIndex: 0 | 1 | 2 | 'SD') => void;
  onOpponentSlotClick: (laneIndex: LaneIndex, slotIndex: 0 | 1 | 2) => void;
  onPublicDieClick: (laneIndex: LaneIndex, publicIndex: 0 | 1) => void;
  onBoardDiePointerDown: (
    e: React.PointerEvent,
    die: DieItem,
    laneIndex: LaneIndex,
    slotIndex: 0 | 1 | 2 | 'SD'
  ) => void;
}

function renderStars(count: number): string {
  if (count <= 0) return '—';
  return '★'.repeat(Math.min(8, count));
}

export const LaneCard: React.FC<LaneCardProps> = ({
  lane,
  phase,
  viewer,
  viewerName,
  opponentName,
  wasSuddenDeath,
  canInteract,
  canSelectSkillTargets,
  skillDraft,
  hasSelectedHandDie,
  dragOrigin,
  hoverTarget,
  lastAnimatedDieIds,
  showOutcomeBadge,
  revealedOpponentDieIds,
  activePlacingDieId = null,
  mysteryTerrainFlipped = true,
  onLaneClick,
  onSlotClick,
  onOpponentSlotClick,
  onPublicDieClick,
  onBoardDiePointerDown,
}) => {
  const opponent: PlayerId = viewer === 'P1' ? 'P2' : 'P1';

  const isRevealPhase =
    phase === 'R1_REVEAL' ||
    phase === 'R2_REVEAL' ||
    phase === 'FINAL_REVEAL' ||
    phase === 'SUDDEN_DEATH_REVEAL';
  const isRevealOrEnd =
    isRevealPhase || phase === 'R2_SKILL_REVEAL' || phase === 'GAME_OVER';
  const currentRoundTag = getCurrentRoundTag(phase);

  const isTerrainVisiblyRevealed =
    lane.terrainRevealed && (phase !== 'R1_REVEAL' || mysteryTerrainFlipped);
  const effectiveTerrain: TerrainId = isTerrainVisiblyRevealed
    ? lane.terrain
    : 'NORMAL';
  const terrainInfo = TERRAIN_META[effectiveTerrain];

  const isOpponentDieVisible = (d: DieItem | null): d is DieItem => {
    if (!d) return false;
    if (!isRevealOrEnd) {
      return Boolean(d.locked);
    }
    if (
      isRevealPhase &&
      d.roundPlaced === currentRoundTag &&
      revealedOpponentDieIds !== undefined
    ) {
      return revealedOpponentDieIds.includes(d.id);
    }
    return true;
  };

  const viewerDice = getLaneDiceForPlayer(lane, viewer);
  const viewerEval: EvaluatedHand = evaluateBestHandForLane(
    viewerDice,
    effectiveTerrain
  );

  const oppVisiblePrivateDice = lane.slots[opponent].filter(isOpponentDieVisible);
  const oppSdRaw = lane.suddenDeathSlot[opponent];
  const oppVisibleDice: DieItem[] = [
    ...lane.publicDice,
    ...oppVisiblePrivateDice,
    ...(isOpponentDieVisible(oppSdRaw) ? [oppSdRaw] : []),
  ];
  const oppEval: EvaluatedHand = evaluateBestHandForLane(
    oppVisibleDice,
    effectiveTerrain
  );

  const showSuddenDeathSlots =
    wasSuddenDeath ||
    phase === 'SUDDEN_DEATH_PLACE' ||
    phase === 'SUDDEN_DEATH_REVEAL';

  const isHighCelebration =
    showOutcomeBadge &&
    (viewerEval.rank >= HandRank.FULL_HOUSE ||
      Boolean(viewerEval.thresholdTriggered)) &&
    ((viewer === 'P1' && lane.outcome === 'P1_WIN') ||
      (viewer === 'P2' && lane.outcome === 'P2_WIN'));

  // Skill targetability checks during R2_SKILL
  const activeSkill = canSelectSkillTargets ? skillDraft.selectedSkillId : null;
  const viewerHasEmptySlotInLane = lane.slots[viewer].some((d) => d === null);
  const isSharedOccupiedLane =
    lane.slots[viewer].some((d) => d !== null) &&
    lane.slots[opponent].some((d) => d !== null);

  const isMoveDestCandidate =
    activeSkill === 'MOVE_OWN_DIE' &&
    skillDraft.ownBoardTarget !== null &&
    skillDraft.ownBoardTarget.lane !== lane.index &&
    viewerHasEmptySlotInLane;
  const isMoveDestSelected =
    isMoveDestCandidate && skillDraft.destLane === lane.index;
  const isTerrainShuffleHighlighted =
    activeSkill === 'SHUFFLE_TERRAIN' && lane.terrain !== 'NORMAL';

  const isLaneHovered = hoverTarget?.lane === lane.index;

  let outcomeBadge: { text: string; style: string } | null = null;
  if (showOutcomeBadge && lane.outcome) {
    if (lane.outcome === 'TIE') {
      outcomeBadge = {
        text: '🤝 平手',
        style: 'bg-slate-700 text-white border-slate-500',
      };
    } else {
      const viewerWon =
        (viewer === 'P1' && lane.outcome === 'P1_WIN') ||
        (viewer === 'P2' && lane.outcome === 'P2_WIN');
      outcomeBadge = viewerWon
        ? {
            text: `🏆 ${viewerName}勝`,
            style:
              viewer === 'P1'
                ? 'bg-indigo-600 text-white border-indigo-400 shadow-[0_4px_14px_rgba(79,70,229,0.4)]'
                : 'bg-rose-500 text-white border-rose-300 shadow-[0_4px_14px_rgba(244,63,94,0.4)]',
          }
        : {
            text: `${opponentName}勝`,
            style:
              opponent === 'P2'
                ? 'bg-rose-500 text-white border-rose-300'
                : 'bg-indigo-600 text-white border-indigo-400',
          };
    }
  }

  const viewerAccentBorder =
    viewer === 'P1' ? 'hover:border-indigo-400' : 'hover:border-rose-400';

  const cardRing = isMoveDestSelected
    ? 'ring-4 ring-emerald-500 border-emerald-400 bg-emerald-50/30'
    : isMoveDestCandidate
    ? 'ring-2 ring-amber-400 border-amber-400 bg-amber-50/20 cursor-pointer hover:ring-4'
    : isLaneHovered
    ? viewer === 'P1'
      ? 'ring-4 ring-indigo-500 border-indigo-400 bg-indigo-50/25'
      : 'ring-4 ring-rose-500 border-rose-400 bg-rose-50/25'
    : isHighCelebration
    ? 'ring-4 ring-amber-400 border-amber-300 shadow-[0_6px_24px_rgba(251,191,36,0.25)]'
    : 'border-slate-200/95';

  return (
    <section
      data-drop-lane={lane.index}
      onClick={() => {
        if (isMoveDestCandidate) {
          onLaneClick(lane.index);
          return;
        }
        if (canInteract && hasSelectedHandDie) {
          onLaneClick(lane.index);
        }
      }}
      className={`relative flex flex-col justify-between bg-white rounded-2xl sm:rounded-3xl border-2 shadow-[0_3px_14px_rgba(15,23,42,0.05)] p-2.5 sm:p-4 transition-all duration-200 ${cardRing} ${
        canInteract && hasSelectedHandDie
          ? `cursor-pointer ${viewerAccentBorder}`
          : ''
      }`}
    >
      {/* Top: Lane Header + Opponent Zone */}
      <div>
        <div className="flex items-center justify-between gap-1 mb-2">
          <span className="text-sm sm:text-lg font-black text-slate-800 tracking-tight">
            {lane.title}
          </span>
          {outcomeBadge ? (
            <span
              className={`animate-badge-pop px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-black border ${outcomeBadge.style}`}
            >
              {outcomeBadge.text}
            </span>
          ) : isMoveDestSelected ? (
            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-black">
              ✓ 調入此線
            </span>
          ) : isMoveDestCandidate ? (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black animate-pulse">
              點此調入
            </span>
          ) : (
            <span className="text-xs sm:text-sm font-bold text-slate-500 truncate">
              {opponentName}
            </span>
          )}
        </div>

        <div
          className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl mb-2 text-xs sm:text-sm border ${
            opponent === 'P2'
              ? 'bg-rose-50 border-rose-200/80 text-rose-950'
              : 'bg-indigo-50 border-indigo-200/80 text-indigo-950'
          }`}
        >
          <span className="font-extrabold truncate">{oppEval.detailLabel}</span>
          <span className="font-black text-amber-500 tracking-tighter text-xs sm:text-sm ml-1 shrink-0">
            {renderStars(oppEval.effectiveStars)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 py-1.5 px-1.5 rounded-2xl bg-slate-50 border border-slate-200/70">
          {([0, 1, 2] as const).map((sIdx) => {
            const rawDie = lane.slots[opponent][sIdx];
            const visibleDie = isOpponentDieVisible(rawDie) ? rawDie : null;
            const highlightTag =
              phase === 'GAME_OVER'
                ? wasSuddenDeath
                  ? 'SD'
                  : 3
                : currentRoundTag;
            const isNewlyPlacedThisRound =
              Boolean(visibleDie) &&
              phase !== 'R2_SKILL_REVEAL' &&
              isRevealOrEnd &&
              visibleDie!.roundPlaced === highlightTag;
            const isActivelyLanding =
              Boolean(visibleDie) && activePlacingDieId === visibleDie!.id;

            const isEnemySkillTargetable =
              Boolean(visibleDie) &&
              activeSkill === 'SWAP_ENEMY_SAME_LANE' &&
              isSharedOccupiedLane;
            const isEnemySkillSelected =
              isEnemySkillTargetable &&
              skillDraft.enemyBoardTarget?.lane === lane.index &&
              skillDraft.enemyBoardTarget?.slot === sIdx;

            return (
              <div
                key={sIdx}
                onClick={(e) => {
                  if (isEnemySkillTargetable || isEnemySkillSelected) {
                    e.stopPropagation();
                    onOpponentSlotClick(lane.index, sIdx);
                  }
                }}
                className={`w-8 h-8 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl border-2 flex items-center justify-center transition-colors ${
                  isActivelyLanding
                    ? 'border-amber-400 bg-amber-50 animate-slot-arrival'
                    : visibleDie?.skillModified
                    ? 'border-emerald-400 bg-emerald-50/60'
                    : isNewlyPlacedThisRound
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-dashed border-slate-200 bg-white/80'
                }`}
              >
                {visibleDie && (
                  <DieView
                    value={visibleDie.value}
                    theme={opponent}
                    size="md"
                    locked={Boolean(visibleDie.locked)}
                    skillTargetable={
                      isEnemySkillTargetable && !isEnemySkillSelected
                    }
                    skillSelected={isEnemySkillSelected}
                    skillModified={Boolean(visibleDie.skillModified)}
                    newlyRevealed={isNewlyPlacedThisRound}
                    placingIn={isActivelyLanding}
                    invalidated={oppEval.invalidDieIds.includes(visibleDie.id)}
                    wildTarget={oppEval.wildResolutions[visibleDie.id]}
                    droppedInSuddenDeath={oppEval.droppedDieIds.includes(
                      visibleDie.id
                    )}
                    chosenInSuddenDeath={
                      oppVisibleDice.length === 6 &&
                      oppEval.chosenDieIds.includes(visibleDie.id)
                    }
                    rolling={lastAnimatedDieIds.includes(visibleDie.id)}
                    title={
                      isEnemySkillTargetable
                        ? '點選對手此骰與你同線私骰互換'
                        : undefined
                    }
                  />
                )}
              </div>
            );
          })}

          {showSuddenDeathSlots && (() => {
            const sdRaw = lane.suddenDeathSlot[opponent];
            const sdVisible = isOpponentDieVisible(sdRaw) ? sdRaw : null;
            const isSdNew =
              Boolean(sdVisible) &&
              (phase === 'SUDDEN_DEATH_REVEAL' ||
                (phase === 'GAME_OVER' && wasSuddenDeath)) &&
              sdVisible!.roundPlaced === 'SD';
            const isSdLanding =
              Boolean(sdVisible) && activePlacingDieId === sdVisible!.id;

            return (
              <div
                className={`w-8 h-8 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl border-2 flex items-center justify-center transition-colors ${
                  isSdLanding
                    ? 'border-amber-500 bg-amber-100 animate-slot-arrival'
                    : 'border-dashed border-amber-300 bg-amber-50/50'
                }`}
                title="對手加時破和骰槽"
              >
                {sdVisible && (
                  <DieView
                    value={sdVisible.value}
                    theme={opponent}
                    size="md"
                    locked={Boolean(sdVisible.locked)}
                    newlyRevealed={isSdNew}
                    placingIn={isSdLanding}
                    invalidated={oppEval.invalidDieIds.includes(sdVisible.id)}
                    wildTarget={oppEval.wildResolutions[sdVisible.id]}
                    droppedInSuddenDeath={oppEval.droppedDieIds.includes(
                      sdVisible.id
                    )}
                    chosenInSuddenDeath={
                      oppVisibleDice.length === 6 &&
                      oppEval.chosenDieIds.includes(sdVisible.id)
                    }
                  />
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Middle: Enlarged Public Dice + Special Terrain Rule Banner */}
      <div className="flex-1 my-2.5 sm:my-3.5 py-2.5 sm:py-3 px-1.5 sm:px-3 rounded-2xl bg-slate-50/90 border border-slate-200/80 flex flex-col items-center justify-center gap-2">
        {!isTerrainVisiblyRevealed ? (
          <div
            className="w-full py-1.5 px-2 sm:px-2.5 rounded-xl bg-gradient-to-r from-amber-100 via-indigo-100 to-amber-100 border-2 border-indigo-300 text-center animate-mystery-glow"
            title="第 1 回合開牌後將揭曉此場地的特殊規則！"
          >
            <div className="text-xs sm:text-base font-black text-indigo-900 flex items-center justify-center gap-1">
              <span>✨</span>
              <span>? 神秘特殊地形</span>
            </div>
            <div className="text-[11px] sm:text-xs font-bold text-indigo-700 leading-snug mt-0.5">
              R1 開牌後翻開特殊規則
            </div>
          </div>
        ) : lane.terrain !== 'NORMAL' ? (
          <div
            key={lane.terrain}
            className={`w-full py-1.5 px-2 sm:px-2.5 rounded-xl border-2 text-center ${
              lane.isMystery ? 'animate-flip-in' : ''
            } ${terrainInfo.badgeStyle} ${
              isTerrainShuffleHighlighted
                ? 'ring-4 ring-emerald-500 shadow-md'
                : ''
            }`}
            title={terrainInfo.fullDescription}
          >
            <div className="text-xs sm:text-base font-black flex items-center justify-center gap-1.5 leading-tight">
              <span className="text-sm sm:text-lg">{terrainInfo.icon}</span>
              <span>{terrainInfo.name}</span>
            </div>
            <div className="text-[11px] sm:text-xs font-bold opacity-90 leading-snug mt-0.5">
              {terrainInfo.shortRule}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col items-center justify-center gap-1 py-0.5">
          <span className="text-[10px] sm:text-xs font-extrabold text-slate-400 tracking-wider leading-none">
            公共骰
          </span>
          <div className="flex items-center justify-center gap-1.5 sm:gap-3">
            {lane.publicDice.map((pubDie, pIdx) => {
              const typedPubIdx = pIdx as 0 | 1;
              const isPubSelected =
                ((activeSkill === 'REROLL_PUBLIC' ||
                  activeSkill === 'SWAP_PUBLIC_HAND') &&
                  skillDraft.publicTargetA?.lane === lane.index &&
                  skillDraft.publicTargetA?.publicIndex === typedPubIdx) ||
                (activeSkill === 'SWAP_PUBLIC' &&
                  ((skillDraft.publicTargetA?.lane === lane.index &&
                    skillDraft.publicTargetA?.publicIndex === typedPubIdx) ||
                    (skillDraft.publicTargetB?.lane === lane.index &&
                      skillDraft.publicTargetB?.publicIndex === typedPubIdx)));

              const isPubTargetable =
                activeSkill === 'REROLL_PUBLIC' ||
                activeSkill === 'SWAP_PUBLIC_HAND' ||
                activeSkill === 'SWAP_PUBLIC';

              return (
                <DieView
                  key={pubDie.id}
                  value={pubDie.value}
                  theme="PUBLIC"
                  size="public"
                  skillTargetable={isPubTargetable && !isPubSelected}
                  skillSelected={isPubSelected}
                  skillModified={Boolean(pubDie.skillModified)}
                  rolling={lastAnimatedDieIds.includes(pubDie.id)}
                  invalidated={viewerEval.invalidDieIds.includes(pubDie.id)}
                  wildTarget={viewerEval.wildResolutions[pubDie.id]}
                  droppedInSuddenDeath={viewerEval.droppedDieIds.includes(
                    pubDie.id
                  )}
                  chosenInSuddenDeath={
                    viewerDice.length === 6 &&
                    viewerEval.chosenDieIds.includes(pubDie.id)
                  }
                  onClick={(e) => {
                    if (isPubTargetable || isPubSelected) {
                      e.stopPropagation();
                      onPublicDieClick(lane.index, typedPubIdx);
                    }
                  }}
                  title={
                    isPubTargetable
                      ? '點選此公共骰作為技能目標'
                      : '雙方共用的公共骰'
                  }
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom: Active Player's Private Slots + Live Hand Preview */}
      <div>
        <div
          className={`flex items-center justify-center gap-1.5 sm:gap-2.5 py-2 px-1.5 rounded-2xl border-2 transition-colors ${
            viewer === 'P1'
              ? 'bg-indigo-50/60 border-indigo-200/80'
              : 'bg-rose-50/60 border-rose-200/80'
          }`}
        >
          {([0, 1, 2] as const).map((sIdx) => {
            const die = lane.slots[viewer][sIdx];
            const isSlotHovered =
              hoverTarget?.lane === lane.index && hoverTarget?.slot === sIdx;
            const isDraggingThis =
              dragOrigin?.source === 'BOARD' &&
              dragOrigin.fromLane === lane.index &&
              dragOrigin.fromSlot === sIdx;

            const canDropHere =
              phase !== 'SUDDEN_DEATH_PLACE' &&
              canInteract &&
              (!die || !die.locked);

            const isOwnDieSkillTargetable =
              Boolean(die) &&
              (activeSkill === 'MOVE_OWN_DIE' ||
                (activeSkill === 'SWAP_ENEMY_SAME_LANE' &&
                  isSharedOccupiedLane));
            const isOwnDieSkillSelected =
              isOwnDieSkillTargetable &&
              skillDraft.ownBoardTarget?.lane === lane.index &&
              skillDraft.ownBoardTarget?.slot === sIdx;

            return (
              <div
                key={sIdx}
                data-drop-lane={lane.index}
                data-drop-slot={sIdx}
                onClick={(e) => {
                  e.stopPropagation();
                  if (canSelectSkillTargets) {
                    if (isOwnDieSkillTargetable || isOwnDieSkillSelected) {
                      onSlotClick(lane.index, sIdx);
                      return;
                    }
                    if (!die && isMoveDestCandidate) {
                      onLaneClick(lane.index);
                      return;
                    }
                  }
                  if (canInteract) {
                    onSlotClick(lane.index, sIdx);
                  }
                }}
                className={`w-8 h-8 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl flex items-center justify-center transition-all ${
                  !die && isMoveDestSelected
                    ? 'border-2 border-emerald-500 bg-emerald-50 cursor-pointer'
                    : !die && isMoveDestCandidate
                    ? 'border-2 border-dashed border-amber-500 bg-amber-50 cursor-pointer'
                    : isSlotHovered && canDropHere
                    ? 'border-2 border-amber-400 bg-amber-50 scale-105'
                    : !die && canDropHere && hasSelectedHandDie
                    ? viewer === 'P1'
                      ? 'border-2 border-dashed border-indigo-500 bg-white cursor-pointer shadow-sm'
                      : 'border-2 border-dashed border-rose-500 bg-white cursor-pointer shadow-sm'
                    : 'border-2 border-dashed border-slate-300 bg-white/90'
                }`}
              >
                {die ? (
                  <DieView
                    value={die.value}
                    theme={viewer}
                    size="md"
                    locked={Boolean(die.locked)}
                    skillTargetable={
                      isOwnDieSkillTargetable && !isOwnDieSkillSelected
                    }
                    skillSelected={isOwnDieSkillSelected}
                    skillModified={Boolean(die.skillModified)}
                    interactive={canInteract && !die.locked}
                    draggingOrigin={isDraggingThis}
                    invalidated={viewerEval.invalidDieIds.includes(die.id)}
                    wildTarget={viewerEval.wildResolutions[die.id]}
                    droppedInSuddenDeath={viewerEval.droppedDieIds.includes(
                      die.id
                    )}
                    chosenInSuddenDeath={
                      viewerDice.length === 6 &&
                      viewerEval.chosenDieIds.includes(die.id)
                    }
                    rolling={lastAnimatedDieIds.includes(die.id)}
                    onPointerDown={(e) => {
                      if (canInteract && !die.locked) {
                        onBoardDiePointerDown(e, die, lane.index, sIdx);
                      }
                    }}
                    title={
                      isOwnDieSkillTargetable
                        ? '點選此骰作為破局技能目標'
                        : die.locked
                        ? '已公開鎖定骰'
                        : '點擊退回手牌，或拖曳交換位置'
                    }
                  />
                ) : !die && isMoveDestCandidate ? (
                  <span className="text-xs font-black text-amber-600">調入</span>
                ) : (
                  canDropHere && (
                    <span className="text-xs font-bold text-slate-300">+</span>
                  )
                )}
              </div>
            );
          })}

          {showSuddenDeathSlots && (
            <div
              data-drop-lane={lane.index}
              data-drop-slot="SD"
              onClick={(e) => {
                e.stopPropagation();
                if (canInteract && phase === 'SUDDEN_DEATH_PLACE') {
                  onSlotClick(lane.index, 'SD');
                }
              }}
              title="破和加時第 10 粒骰槽（6 選 5）"
              className={`w-8 h-8 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl flex items-center justify-center transition-all ${
                hoverTarget?.lane === lane.index && hoverTarget?.slot === 'SD'
                  ? 'border-2 border-amber-500 bg-amber-100 scale-105'
                  : phase === 'SUDDEN_DEATH_PLACE' && canInteract
                  ? 'border-2 border-dashed border-amber-500 bg-amber-50 cursor-pointer animate-pulse'
                  : 'border-2 border-dashed border-amber-300 bg-amber-50/60'
              }`}
            >
              {lane.suddenDeathSlot[viewer] ? (
                <DieView
                  value={lane.suddenDeathSlot[viewer]!.value}
                  theme={viewer}
                  size="md"
                  locked={Boolean(lane.suddenDeathSlot[viewer]!.locked)}
                  interactive={
                    canInteract && !lane.suddenDeathSlot[viewer]!.locked
                  }
                  draggingOrigin={
                    dragOrigin?.source === 'BOARD' &&
                    dragOrigin.fromLane === lane.index &&
                    dragOrigin.fromSlot === 'SD'
                  }
                  invalidated={viewerEval.invalidDieIds.includes(
                    lane.suddenDeathSlot[viewer]!.id
                  )}
                  wildTarget={
                    viewerEval.wildResolutions[lane.suddenDeathSlot[viewer]!.id]
                  }
                  droppedInSuddenDeath={viewerEval.droppedDieIds.includes(
                    lane.suddenDeathSlot[viewer]!.id
                  )}
                  chosenInSuddenDeath={
                    viewerDice.length === 6 &&
                    viewerEval.chosenDieIds.includes(
                      lane.suddenDeathSlot[viewer]!.id
                    )
                  }
                  onPointerDown={(e) => {
                    const sdDie = lane.suddenDeathSlot[viewer]!;
                    if (canInteract && !sdDie.locked) {
                      onBoardDiePointerDown(e, sdDie, lane.index, 'SD');
                    }
                  }}
                />
              ) : (
                <span className="text-xs sm:text-sm font-black text-amber-600">
                  +1
                </span>
              )}
            </div>
          )}
        </div>

        <div
          className={`mt-2 px-3 py-2 rounded-xl border-2 transition-all ${
            viewerEval.thresholdTriggered
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : viewer === 'P1'
              ? 'bg-indigo-600 text-white border-indigo-700'
              : 'bg-rose-500 text-white border-rose-600'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs sm:text-base font-black truncate">
              {viewerEval.detailLabel}
            </span>
            <span
              className={`text-xs sm:text-sm font-black tracking-tighter shrink-0 ${
                viewerEval.thresholdTriggered
                  ? 'text-amber-600'
                  : 'text-amber-300'
              }`}
              title={`目前戰力星級：${viewerEval.effectiveStars} 星`}
            >
              {renderStars(viewerEval.effectiveStars)}
            </span>
          </div>
          {viewerEval.terrainHint && (
            <div
              className={`text-[11px] sm:text-xs font-extrabold mt-0.5 leading-snug truncate ${
                viewerEval.thresholdTriggered
                  ? 'text-amber-800'
                  : 'text-white/95'
              }`}
            >
              {viewerEval.terrainHint}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
