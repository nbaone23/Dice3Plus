import React from 'react';
import { SKILL_META } from '../engine/skills';
import { TERRAIN_META } from '../engine/terrains';
import {
  DieItem,
  DieValue,
  LaneState,
  PlayerId,
  PlayerState,
  RerollRecord,
  SkillAction,
  SkillId,
  SkillResolutionRecord,
  TurnPhase,
} from '../engine/types';
import { DieView } from './DieView';
import { DragOrigin } from './LaneCard';
import { buildReadySkillAction, SkillDraftState } from './skillTargeting';

interface HandTrayProps {
  phase: TurnPhase;
  viewer: PlayerId;
  viewerState: PlayerState;
  opponentName: string;
  opponentConfirmed: boolean;
  placedCount: number;
  requiredCount: number;
  selectedHandDieId: string | null;
  skillDraft: SkillDraftState;
  lastSkillRecords: SkillResolutionRecord[];
  dragOrigin: DragOrigin | null;
  isHandDropHovered: boolean;
  lastAnimatedDieIds: string[];
  lastRerollRecords: RerollRecord[];
  matchWinner: 'P1' | 'P2' | 'DRAW' | null;
  p1Name?: string;
  p2Name?: string;
  wasSuddenDeath: boolean;
  lanes: [LaneState, LaneState, LaneState];
  mysteryTerrainFlipped?: boolean;
  onSelectHandDie: (dieId: string) => void;
  onHandDiePointerDown: (e: React.PointerEvent, die: DieItem) => void;
  onToggleRerollDie: (dieId: string) => void;
  onCommitReroll: (skip: boolean) => void;
  onSelectSkillCard: (skillId: SkillId) => void;
  onSelectSkillHandDie: (dieId: string) => void;
  onCommitSkill: (action: SkillAction) => void;
  onConfirmTurn: () => void;
  onAdvanceReveal: () => void;
  onRestart: () => void;
}

export const HandTray: React.FC<HandTrayProps> = ({
  phase,
  viewer,
  viewerState,
  opponentName,
  opponentConfirmed,
  placedCount,
  requiredCount,
  selectedHandDieId,
  skillDraft,
  lastSkillRecords,
  dragOrigin,
  isHandDropHovered,
  lastAnimatedDieIds,
  lastRerollRecords,
  matchWinner,
  p1Name = '玩家 1',
  p2Name,
  wasSuddenDeath,
  lanes,
  mysteryTerrainFlipped = true,
  onSelectHandDie,
  onHandDiePointerDown,
  onToggleRerollDie,
  onCommitReroll,
  onSelectSkillCard,
  onSelectSkillHandDie,
  onCommitSkill,
  onConfirmTurn,
  onAdvanceReveal,
  onRestart,
}) => {
  const isR3RerollStep = phase === 'R3_TURN' && !viewerState.rerollDone;
  const isPlacement =
    (phase === 'R1_PLACE' ||
      phase === 'R2_PLACE' ||
      (phase === 'R3_TURN' && viewerState.rerollDone) ||
      phase === 'SUDDEN_DEATH_PLACE') &&
    !viewerState.confirmed;

  const readyToConfirm = isPlacement && placedCount === requiredCount;
  const mysteryLane =
    lanes.find((l) => l.terrain !== 'NORMAL') ?? lanes.find((l) => l.isMystery);

  const rerollFromMap: Record<string, DieValue> = {};
  for (const rec of lastRerollRecords) {
    if (rec.player === viewer) {
      rerollFromMap[rec.dieId] = rec.fromValue;
    }
  }

  // 1. Game Over Summary Card
  if (phase === 'GAME_OVER') {
    const p1Wins = lanes.filter((l) => l.outcome === 'P1_WIN').length;
    const p2Wins = lanes.filter((l) => l.outcome === 'P2_WIN').length;
    const ties = lanes.filter((l) => l.outcome === 'TIE').length;

    const resolvedP2 = p2Name ?? (opponentName === '玩家 1' ? '玩家 2' : opponentName);
    let headline = '🤝 勢均力敵・雙方和局！';
    let bannerTheme = 'from-slate-700 to-slate-800 text-white';
    if (matchWinner === 'P1') {
      headline = `🏆 ${p1Name} 獲勝！`;
      bannerTheme = 'from-indigo-600 to-sky-600 text-white';
    } else if (matchWinner === 'P2') {
      headline = `🏆 ${resolvedP2} 獲勝！`;
      bannerTheme = 'from-rose-500 to-orange-500 text-white';
    }

    return (
      <div className="w-full pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div
          className={`w-full rounded-3xl bg-gradient-to-r ${bannerTheme} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-lg`}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xl sm:text-2xl font-black">{headline}</span>
              {wasSuddenDeath && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  ⚡ 經破和加時賽
                </span>
              )}
            </div>
            <p className="text-sm sm:text-base opacity-95 font-semibold mt-1">
              三線戰果：{p1Name} 贏 {p1Wins} 線 · {resolvedP2} 贏 {p2Wins} 線
              {ties > 0 ? ` · ${ties} 線平手` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onRestart}
            className="px-7 py-3.5 rounded-2xl bg-white text-slate-900 hover:bg-amber-300 font-black text-base sm:text-lg shadow-md transition-all cursor-pointer active:scale-95"
          >
            🎲 再戰一局
          </button>
        </div>
      </div>
    );
  }

  // 2. R2 Active Skill Selection Panel (`R2_SKILL`)
  if (phase === 'R2_SKILL') {
    const readyAction = buildReadySkillAction(skillDraft);
    const needsHandSwap = skillDraft.selectedSkillId === 'SWAP_PUBLIC_HAND';

    return (
      <div className="w-full rounded-3xl bg-white border-2 border-amber-400 shadow-[0_8px_26px_rgba(245,158,11,0.16)] px-3.5 sm:px-5 py-3.5 sm:py-4 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs sm:text-sm font-black">
                ⚡ {viewerState.name} 破局技（2 揀 1）
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-600">
                點選其中 1 張技能卡再指定目標，或直接跳過保留現狀
              </span>
            </div>
            {opponentConfirmed && (
              <span className="text-xs sm:text-sm font-extrabold text-emerald-600">
                ✓ {opponentName} 已揀好準備開技
              </span>
            )}
          </div>

          {/* 2 Selectable Active Skill Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {viewerState.skills.map((sId) => {
              const meta = SKILL_META[sId];
              const isSelected = skillDraft.selectedSkillId === sId;
              return (
                <button
                  key={sId}
                  type="button"
                  disabled={viewerState.confirmed}
                  onClick={() => onSelectSkillCard(sId)}
                  className={`text-left p-3 sm:p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/90 ring-4 ring-emerald-400/35 shadow-md -translate-y-0.5'
                      : 'border-slate-200 bg-slate-50/70 hover:border-amber-400 hover:bg-amber-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-1.5">
                      <span className="text-xl">{meta.icon}</span>
                      <span>{meta.name}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {isSelected ? '✓ 已選取' : '點擊選用'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-1 leading-snug">
                    {meta.fullDesc}
                  </p>
                  {isSelected && (
                    <div className="mt-1.5 text-xs font-extrabold text-emerald-700">
                      👉 {meta.stepHint}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Hand Dice Row (interactive when SWAP_PUBLIC_HAND is chosen; visible for reference otherwise!) */}
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
            <div
              className={`flex-1 px-3 py-2 rounded-2xl border-2 flex items-center flex-wrap gap-2 sm:gap-2.5 ${
                needsHandSwap
                  ? 'border-amber-400 bg-amber-50/60'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <span className="text-xs font-black text-slate-500 mr-1">
                {needsHandSwap ? '👉 點選 1 粒手牌換走公共骰：' : '目前剩餘手牌：'}
              </span>
              {viewerState.hand.map((die) => {
                const isPickedForSwap =
                  needsHandSwap && skillDraft.handDieId === die.id;
                return (
                  <DieView
                    key={die.id}
                    value={die.value}
                    theme={viewer}
                    size="sm"
                    skillTargetable={
                      needsHandSwap &&
                      !isPickedForSwap &&
                      !viewerState.confirmed
                    }
                    skillSelected={isPickedForSwap}
                    onClick={() => {
                      if (!viewerState.confirmed && needsHandSwap) {
                        onSelectSkillHandDie(die.id);
                      }
                    }}
                    title={
                      needsHandSwap
                        ? '點選此手牌與場上私骰互換'
                        : '第 3 回合待用手牌'
                    }
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 w-full lg:w-auto justify-end shrink-0">
              <button
                type="button"
                disabled={viewerState.confirmed || !readyAction}
                onClick={() => {
                  if (readyAction) onCommitSkill(readyAction);
                }}
                className={`flex-1 lg:flex-none px-6 py-3.5 rounded-2xl font-black text-sm sm:text-base transition-all ${
                  !viewerState.confirmed && readyAction
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-[0_6px_18px_rgba(16,185,129,0.38)] cursor-pointer active:scale-95'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                {viewerState.confirmed ? '等待開技...' : '✓ 確認發動技能'}
              </button>
              <button
                type="button"
                disabled={viewerState.confirmed}
                onClick={() => onCommitSkill({ type: 'SKIP' })}
                className="flex-1 lg:flex-none px-5 py-3.5 rounded-2xl font-black text-sm sm:text-base bg-slate-800 hover:bg-slate-900 text-white shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-40"
              >
                跳過唔出技 ➔
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Intermediate Reveal Card (including R2_SKILL_REVEAL!)
  if (
    phase === 'R1_REVEAL' ||
    phase === 'R2_REVEAL' ||
    phase === 'R2_SKILL_REVEAL' ||
    phase === 'FINAL_REVEAL' ||
    phase === 'SUDDEN_DEATH_REVEAL'
  ) {
    const revealedMeta =
      phase === 'R1_REVEAL' && mysteryTerrainFlipped && mysteryLane
        ? TERRAIN_META[mysteryLane.terrain]
        : null;

    return (
      <div className="w-full pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="w-full flex flex-wrap items-center justify-between gap-3 bg-white border-2 border-slate-200 rounded-3xl px-5 py-4 shadow-md">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <span className="text-2xl sm:text-3xl">
              {phase === 'R1_REVEAL'
                ? revealedMeta?.icon ?? '👀'
                : phase === 'R2_REVEAL'
                ? '👀'
                : phase === 'R2_SKILL_REVEAL'
                ? '⚡'
                : '⚔️'}
            </span>
            <div>
              <div className="text-base sm:text-lg font-black text-slate-900">
                {phase === 'R1_REVEAL'
                  ? revealedMeta
                    ? `神秘地形翻開：【${revealedMeta.name}】！`
                    : `正在公開 ${opponentName} 本回合擺放嘅骰仔...`
                  : phase === 'R2_REVEAL'
                  ? `請檢視上方標有「新」字嘅 ${opponentName} 本回合 3 粒落骰`
                  : phase === 'R2_SKILL_REVEAL'
                  ? '破局技能已生效！準備進入第 3 回合決戰（放最後 4 粒骰）'
                  : `正在公開 ${opponentName} 落骰並逐線結算勝負...`}
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-500 mt-0.5">
                {phase === 'R1_REVEAL' && revealedMeta
                  ? revealedMeta.fullDescription
                  : phase === 'R2_REVEAL'
                  ? '下一步雙方將由 2 張暗藏破局技揀選 1 張同步發動！'
                  : phase === 'R2_SKILL_REVEAL'
                  ? lastSkillRecords
                      .map((r) => `${r.playerName}：${r.summaryText}`)
                      .join(' ｜ ')
                  : '睇清楚對手擺位後，可隨時按右方按鈕繼續'}
              </div>
            </div>
          </div>

          {(phase === 'R1_REVEAL' ||
            phase === 'R2_REVEAL' ||
            phase === 'R2_SKILL_REVEAL') && (
            <button
              type="button"
              onClick={onAdvanceReveal}
              className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base shadow-md transition-all cursor-pointer active:scale-95 shrink-0"
            >
              {phase === 'R2_REVEAL'
                ? '進入破局技能階段 ⚡'
                : phase === 'R2_SKILL_REVEAL'
                ? '進入第 3 回合決戰 ➔'
                : '繼續下一回合 ➔'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // 4. Active Hand Tray Card (with compact Secret Skill Preview Bar in R1 & R2!)
  const themeAccent =
    viewer === 'P1'
      ? 'border-indigo-200 bg-indigo-50/50'
      : 'border-rose-200 bg-rose-50/50';

  const showSecretSkillPreview =
    (phase === 'R1_PLACE' || phase === 'R2_PLACE') &&
    viewerState.skills.length > 0;

  return (
    <div
      data-drop-hand="true"
      className={`w-full rounded-3xl bg-white border-2 transition-colors shadow-[0_6px_22px_rgba(15,23,42,0.06)] px-3.5 sm:px-5 py-3.5 sm:py-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] ${
        isHandDropHovered
          ? 'border-amber-400 bg-amber-50/80'
          : 'border-slate-200/95'
      }`}
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`px-3 py-1 rounded-full text-sm sm:text-base font-black ${
                viewer === 'P1'
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {viewerState.name} 的骰仔（剩 {viewerState.hand.length} 粒）
            </span>

            {viewerState.usedSkillId && (
              <span className="text-xs font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                ⚡ 已出技：{SKILL_META[viewerState.usedSkillId].icon}{' '}
                {SKILL_META[viewerState.usedSkillId].name}
              </span>
            )}

            {Object.keys(rerollFromMap).length > 0 && (
              <span className="text-xs sm:text-sm font-black text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                🎲 重擲紀錄：
                {lastRerollRecords
                  .filter((r) => r.player === viewer)
                  .map((r) => `${r.fromValue}➔${r.toValue}`)
                  .join('、')}
              </span>
            )}
          </div>

          <div className="text-xs sm:text-sm font-bold text-slate-500">
            {isHandDropHovered ? (
              <span className="text-amber-700 font-black">
                ↩ 放開即可將骰仔退回手牌
              </span>
            ) : opponentConfirmed ? (
              <span className="text-emerald-600 font-extrabold">
                ✓ {opponentName} 已放好準備開牌
              </span>
            ) : (
              <span>由細到大自動排列</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
          <div
            className={`flex-1 min-h-[68px] sm:min-h-[82px] px-3 py-2.5 rounded-2xl border-2 flex items-center flex-wrap gap-2 sm:gap-3 ${themeAccent}`}
          >
            {viewerState.hand.length === 0 ? (
              <span className="text-sm sm:text-base font-bold text-slate-400 mx-auto">
                手牌已全部放上戰場（點擊場上本回合骰仔可退回）
              </span>
            ) : (
              viewerState.hand.map((die) => {
                const isSelectedForReroll =
                  isR3RerollStep &&
                  viewerState.selectedRerollIds.includes(die.id);
                const isSelectedForPlace =
                  !isR3RerollStep && selectedHandDieId === die.id;
                const isDraggingThis =
                  dragOrigin?.source === 'HAND' && dragOrigin.die.id === die.id;

                return (
                  <DieView
                    key={die.id}
                    value={die.value}
                    theme={viewer}
                    size="lg"
                    rerollFrom={rerollFromMap[die.id]}
                    selected={isSelectedForReroll || isSelectedForPlace}
                    draggingOrigin={isDraggingThis}
                    rolling={lastAnimatedDieIds.includes(die.id)}
                    interactive={!viewerState.confirmed}
                    onClick={() => {
                      if (viewerState.confirmed) return;
                      if (isR3RerollStep) {
                        onToggleRerollDie(die.id);
                      } else {
                        onSelectHandDie(die.id);
                      }
                    }}
                    onPointerDown={(e) => {
                      if (viewerState.confirmed || isR3RerollStep) return;
                      onHandDiePointerDown(e, die);
                    }}
                    title={
                      isR3RerollStep
                        ? '點擊選取／取消重擲此骰'
                        : '點擊選取或直接拖曳至上方戰場'
                    }
                  />
                );
              })
            )}
          </div>

          {isR3RerollStep ? (
            <div className="flex items-center gap-2.5 w-full lg:w-auto justify-end">
              <button
                type="button"
                disabled={viewerState.selectedRerollIds.length === 0}
                onClick={() => onCommitReroll(false)}
                className={`flex-1 lg:flex-none px-5 py-3.5 sm:py-4 rounded-2xl font-black text-sm sm:text-base transition-all ${
                  viewerState.selectedRerollIds.length > 0
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md cursor-pointer active:scale-95'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                🎲 重擲所選 ({viewerState.selectedRerollIds.length}/3)
              </button>
              <button
                type="button"
                onClick={() => onCommitReroll(true)}
                className="flex-1 lg:flex-none px-5 py-3.5 sm:py-4 rounded-2xl font-black text-sm sm:text-base bg-slate-800 hover:bg-slate-900 text-white shadow-sm transition-all cursor-pointer active:scale-95"
              >
                跳過重擲 ➔
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!readyToConfirm}
              onClick={onConfirmTurn}
              className={`w-full lg:w-auto px-7 py-3.5 sm:py-4 rounded-2xl font-black text-base sm:text-lg tracking-wide transition-all shrink-0 ${
                readyToConfirm
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-[0_6px_18px_rgba(16,185,129,0.38)] cursor-pointer active:scale-95'
                  : 'bg-slate-100 text-slate-400 border-2 border-slate-200 cursor-not-allowed'
              }`}
            >
              {viewerState.confirmed
                ? '已鎖定等待開牌...'
                : readyToConfirm
                ? '✓ 確認鎖定開牌'
                : `還需放 ${Math.max(0, requiredCount - placedCount)} 粒骰`}
            </button>
          )}
        </div>

        {/* Always-visible Secret Skill Cards Preview during R1 & R2 so players can lay traps in advance! */}
        {showSecretSkillPreview && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-xl shrink-0">
              🃏 你嘅暗藏破局技（R2 後 2 揀 1 發動）
            </span>
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {viewerState.skills.map((sId) => {
                const meta = SKILL_META[sId];
                return (
                  <div
                    key={sId}
                    title={meta.fullDesc}
                    className={`px-3 py-1.5 rounded-xl border text-xs sm:text-sm flex items-center gap-1.5 ${meta.badgeClass}`}
                  >
                    <span className="text-base">{meta.icon}</span>
                    <span className="font-black">{meta.name}：</span>
                    <span className="font-semibold opacity-90">
                      {meta.shortDesc}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
