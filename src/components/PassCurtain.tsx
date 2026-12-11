import React from 'react';
import { PlayerId, TurnPhase } from '../engine/types';

interface PassCurtainProps {
  nextPlayer: PlayerId;
  nextPlayerName: string;
  phase: TurnPhase;
  onContinue: () => void;
}

export const PassCurtain: React.FC<PassCurtainProps> = ({
  nextPlayer,
  nextPlayerName,
  phase,
  onContinue,
}) => {
  const isP1 = nextPlayer === 'P1';
  const roundText =
    phase === 'R1_PLACE'
      ? '第 1 回合（暗放 2 粒骰）'
      : phase === 'R2_PLACE'
      ? '第 2 回合（暗放 3 粒骰）'
      : phase === 'R2_SKILL'
      ? '⚡ 破局技能階段（暗選 1 張主動技發動或跳過）'
      : phase === 'R3_TURN'
      ? '第 3 回合決戰（重擲機會 ＋ 擺放 4 粒骰）'
      : '⚡ 破和加時賽（投入第 10 粒骰）';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 text-center">
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-3xl shadow-md mb-4 ${
            isP1
              ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white'
              : 'bg-gradient-to-br from-orange-500 to-rose-500 text-white'
          }`}
        >
          {isP1 ? '🔵' : '🟠'}
        </div>

        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-1">
          同機雙人防偷看遮罩 · 計時已暫停
        </div>

        <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
          請將裝置交給{' '}
          <span className={isP1 ? 'text-indigo-600' : 'text-rose-500'}>
            {nextPlayerName}
          </span>
        </h2>

        <p className="text-sm text-slate-600 font-medium mb-6">
          即將進行：<strong>{roundText}</strong>
          <br />
          <span className="text-xs text-slate-400">
            （對手嘅暗藏技能卡與未公開行動已自動隱藏，請放心操作）
          </span>
        </p>

        <button
          type="button"
          onClick={onContinue}
          className={`w-full py-3.5 px-6 rounded-2xl font-black text-base text-white shadow-lg transition-transform active:scale-95 cursor-pointer ${
            isP1
              ? 'bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700'
              : 'bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600'
          }`}
        >
          我是 {nextPlayerName}，點擊開始回合
        </button>
      </div>
    </div>
  );
};
