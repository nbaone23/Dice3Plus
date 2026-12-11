import React from 'react';
import { GameMode, Scoreboard, TurnPhase } from '../engine/types';

interface TopBarProps {
  mode: GameMode;
  phase: TurnPhase;
  timerSecondsLeft: number;
  timerTotalSeconds: number;
  timerPaused: boolean;
  untimedMode: boolean;
  muted: boolean;
  scoreboard: Scoreboard;
  p1Label?: string;
  p2Label: string;
  onlineRoomCode?: string;
  onChangeMode: (mode: GameMode) => void;
  onTogglePause: () => void;
  onToggleUntimed: () => void;
  onToggleMute: () => void;
  onOpenTutorial: () => void;
  onOpenLobby: () => void;
  onOpenReference: () => void;
  onRestart: () => void;
}

function getPhaseLabel(phase: TurnPhase): {
  tag: string;
  title: string;
  color: string;
} {
  switch (phase) {
    case 'R1_PLACE':
      return {
        tag: 'R1',
        title: '第 1 回合 (放 2 粒)',
        color: 'bg-indigo-600 text-white',
      };
    case 'R1_REVEAL':
      return {
        tag: 'R1',
        title: '開牌與地形揭曉',
        color: 'bg-indigo-600 text-white',
      };
    case 'R2_PLACE':
      return {
        tag: 'R2',
        title: '第 2 回合 (放 3 粒)',
        color: 'bg-sky-600 text-white',
      };
    case 'R2_REVEAL':
      return {
        tag: 'R2',
        title: '第 2 回合開牌',
        color: 'bg-sky-600 text-white',
      };
    case 'R2_SKILL':
      return {
        tag: '⚡破局技',
        title: '發動主動技能 (2揀1)',
        color: 'bg-amber-500 text-slate-950',
      };
    case 'R2_SKILL_REVEAL':
      return {
        tag: '⚡破局技',
        title: '雙方技能結算',
        color: 'bg-emerald-600 text-white',
      };
    case 'R3_TURN':
      return {
        tag: 'R3',
        title: '第 3 回合決戰 (放 4 粒)',
        color: 'bg-rose-600 text-white',
      };
    case 'FINAL_REVEAL':
      return {
        tag: '決戰',
        title: '三線勝負結算',
        color: 'bg-amber-500 text-slate-950',
      };
    case 'SUDDEN_DEATH_PLACE':
      return {
        tag: '⚡加時',
        title: '破和加時賽 (6選5)',
        color: 'bg-amber-500 text-slate-950',
      };
    case 'SUDDEN_DEATH_REVEAL':
      return {
        tag: '⚡加時',
        title: '加時最終結算',
        color: 'bg-amber-500 text-slate-950',
      };
    case 'GAME_OVER':
      return {
        tag: '完局',
        title: '本局結算完成',
        color: 'bg-emerald-600 text-white',
      };
  }
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  phase,
  timerSecondsLeft,
  timerTotalSeconds,
  timerPaused,
  untimedMode,
  muted,
  scoreboard,
  p1Label = '藍',
  p2Label,
  onlineRoomCode,
  onChangeMode,
  onTogglePause,
  onToggleUntimed,
  onToggleMute,
  onOpenTutorial,
  onOpenLobby,
  onOpenReference,
  onRestart,
}) => {
  const phaseInfo = getPhaseLabel(phase);
  const isCountingPhase =
    phase === 'R1_PLACE' ||
    phase === 'R2_PLACE' ||
    phase === 'R2_SKILL' ||
    phase === 'R3_TURN' ||
    phase === 'SUDDEN_DEATH_PLACE';

  const progressPct =
    timerTotalSeconds > 0
      ? Math.max(0, Math.min(100, (timerSecondsLeft / timerTotalSeconds) * 100))
      : 100;

  const isUrgent = !untimedMode && isCountingPhase && timerSecondsLeft <= 5;
  const isWarning =
    !untimedMode &&
    isCountingPhase &&
    timerSecondsLeft > 5 &&
    timerSecondsLeft <= 12;

  const barColor = untimedMode
    ? 'bg-slate-300'
    : isUrgent
    ? 'bg-rose-500'
    : isWarning
    ? 'bg-amber-500'
    : 'bg-emerald-500';

  return (
    <header className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_8px_rgba(15,23,42,0.04)] sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenLobby}
            title="返回主選單與教學頁"
            className="flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white font-black text-lg flex items-center justify-center shadow-sm">
              🎲
            </span>
            <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">
              三線骰局<span className="text-emerald-600">+</span>
            </span>
          </button>

          {mode === 'ONLINE' ? (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black bg-emerald-50 text-emerald-800 rounded-xl px-3 py-2 border border-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>連線房 #{onlineRoomCode || '----'}</span>
            </span>
          ) : (
            <select
              aria-label="選擇遊戲模式"
              value={mode}
              onChange={(e) => onChangeMode(e.target.value as GameMode)}
              className="text-xs sm:text-sm font-extrabold bg-slate-100 hover:bg-slate-200/80 text-slate-800 rounded-xl px-3 py-2 border border-slate-200/90 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="AI_EASY">🤖 輕鬆 AI</option>
              <option value="AI_STRATEGY">🧠 策略 AI</option>
              <option value="PASS_AND_PLAY">👥 同機雙人</option>
            </select>
          )}

          <div
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-black"
            title="連續對局比分"
          >
            <span className="text-indigo-600">
              {p1Label} {scoreboard.p1Wins}
            </span>
            <span className="text-slate-300">:</span>
            <span className="text-rose-500">
              {scoreboard.p2Wins} {p2Label}
            </span>
            {scoreboard.draws > 0 && (
              <span className="text-slate-400 font-bold">
                ({scoreboard.draws}和)
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3.5 justify-center">
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-xl text-xs sm:text-sm font-black tracking-wide shadow-sm ${phaseInfo.color}`}
            >
              {phaseInfo.tag}
            </span>
            <span className="text-sm sm:text-base font-black text-slate-800 hidden sm:inline">
              {phaseInfo.title}
            </span>
          </div>

          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 transition-colors min-w-[130px] sm:min-w-[165px] ${
              isUrgent
                ? 'bg-rose-50 border-rose-400 animate-pulse'
                : timerPaused && !untimedMode
                ? 'bg-amber-50 border-amber-300'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs sm:text-sm font-black leading-none mb-1.5">
                <span className="text-slate-500">
                  {untimedMode
                    ? '無計時'
                    : timerPaused
                    ? '已暫停'
                    : isCountingPhase
                    ? '剩餘時間'
                    : '狀態'}
                </span>
                <span
                  className={`tabular-nums text-sm sm:text-base font-black ${
                    isUrgent
                      ? 'text-rose-600'
                      : timerPaused && !untimedMode
                      ? 'text-amber-700'
                      : 'text-slate-900'
                  }`}
                >
                  {untimedMode
                    ? '∞'
                    : isCountingPhase
                    ? `${timerSecondsLeft}s`
                    : '--'}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{
                    width:
                      untimedMode || !isCountingPhase ? '100%' : `${progressPct}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenTutorial}
            className="px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors cursor-pointer"
            title="查看玩法教學"
          >
            ❓ 教學
          </button>

          {!untimedMode && isCountingPhase && (
            <button
              type="button"
              onClick={onTogglePause}
              className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold border transition-all cursor-pointer ${
                timerPaused
                  ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
            >
              {timerPaused ? '▶ 繼續' : '⏸ 暫停'}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleUntimed}
            className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold border transition-all cursor-pointer ${
              untimedMode
                ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
            title="隨時切換無計時休閒模式"
          >
            {untimedMode ? '♾️ 無計時' : '⏱️ 計時中'}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '開啟音效' : '靜音'}
            className="px-2.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
          >
            {muted ? '🔇' : '🔊'}
          </button>

          <button
            type="button"
            onClick={onOpenReference}
            className="xl:hidden px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
          >
            📖 圖鑑
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
            title="重新開始新的一局"
          >
            ↻ 重開
          </button>
        </div>
      </div>
    </header>
  );
};
