import React, { useState } from 'react';
import { ALL_SKILL_IDS, SKILL_META } from '../engine/skills';
import { GameMode } from '../engine/types';
import { DieView } from './DieView';

interface StartLobbyProps {
  defaultUntimed: boolean;
  onStartGame: (mode: GameMode, untimedMode: boolean) => void;
  onOpenOnlineRoom?: (untimedMode: boolean) => void;
  asModal?: boolean;
  onCloseModal?: () => void;
}

export const StartLobby: React.FC<StartLobbyProps> = ({
  defaultUntimed,
  onStartGame,
  onOpenOnlineRoom,
  asModal = false,
  onCloseModal,
}) => {
  const [untimed, setUntimed] = useState<boolean>(defaultUntimed);

  const tutorialCards = (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-left">
      {/* Step 1 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0">
              1
            </span>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              三線贏兩線
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-snug font-semibold">
            每線用 <strong>2 粒公共骰 ＋ 3 粒私骰</strong> 比牌型，搶贏{' '}
            <strong className="text-indigo-600">2 條線</strong> 即勝！
          </p>
        </div>
        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <DieView value={5} theme="PUBLIC" size="xs" />
            <DieView value={5} theme="PUBLIC" size="xs" />
            <span className="text-xs font-black text-slate-400">+</span>
            <DieView value={5} theme="P1" size="xs" />
            <DieView value={2} theme="P1" size="xs" />
            <DieView value={2} theme="P1" size="xs" />
          </div>
          <span className="text-[11px] sm:text-xs font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200 shrink-0">
            葫蘆 6★
          </span>
        </div>
      </div>

      {/* Step 2: 2 - 3 - 4 with Mini Dice */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-6 h-6 rounded-full bg-sky-600 text-white text-xs font-black flex items-center justify-center shrink-0">
              2
            </span>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              2-3-4 分輪暗放
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-snug font-semibold">
            10 粒手骰按 <strong className="text-sky-700">2 - 3 - 4</strong>{' '}
            分 3 回合暗放上鎖；<strong>R1 後翻開「? 特殊地形」</strong>！
          </p>
        </div>
        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
          <div className="px-1.5 py-1 rounded-xl bg-indigo-50/90 border border-indigo-200/80 flex flex-col items-center gap-1">
            <span className="text-[10px] sm:text-[11px] font-black text-indigo-700 leading-none">
              R1 放 2
            </span>
            <div className="flex items-center gap-0.5">
              <DieView value={3} theme="P1" size="xxs" />
              <DieView value={6} theme="P1" size="xxs" />
            </div>
          </div>

          <div
            className="flex flex-col items-center justify-center leading-none gap-0.5 shrink-0"
            title="第 1 回合後翻開 ? 特殊地形"
          >
            <span className="px-1 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-black leading-none">
              翻?
            </span>
            <span className="text-xs font-black text-slate-300 leading-none">
              ➔
            </span>
          </div>

          <div className="px-1.5 py-1 rounded-xl bg-sky-50/90 border border-sky-200/80 flex flex-col items-center gap-1">
            <span className="text-[10px] sm:text-[11px] font-black text-sky-700 leading-none">
              R2 放 3
            </span>
            <div className="flex items-center gap-0.5">
              <DieView value={4} theme="P1" size="xxs" />
              <DieView value={4} theme="P1" size="xxs" />
              <DieView value={2} theme="P1" size="xxs" />
            </div>
          </div>

          <div
            className="flex flex-col items-center justify-center leading-none gap-0.5 shrink-0"
            title="第 2 回合後發動破局主動技能"
          >
            <span className="px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 text-[9px] font-black leading-none">
              ⚡技
            </span>
            <span className="text-xs font-black text-slate-300 leading-none">
              ➔
            </span>
          </div>

          <div className="px-1.5 py-1 rounded-xl bg-rose-50/90 border border-rose-200/80 flex flex-col items-center gap-1">
            <span className="text-[10px] sm:text-[11px] font-black text-rose-700 leading-none">
              R3 放 4
            </span>
            <div className="flex items-center gap-0.5">
              <DieView value={5} theme="P1" size="xxs" />
              <DieView value={5} theme="P1" size="xxs" />
              <DieView value={1} theme="P1" size="xxs" />
              <DieView value={6} theme="P1" size="xxs" />
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: R2 Active Skill + R3 Reroll & Overtime */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
              3
            </span>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              暗技破局 ＆ 尾輪重擲
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-snug font-semibold">
            開局暗派 <strong className="text-emerald-700">2 張破局技</strong>，
            <strong>R2 後揀 1 張同步發動</strong>；R3 可重擲 3 粒＋剩 1 粒加時！
          </p>
        </div>
        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 flex-wrap">
            {ALL_SKILL_IDS.map((sId) => (
              <span
                key={sId}
                title={`${SKILL_META[sId].name}：${SKILL_META[sId].shortDesc}`}
                className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-extrabold text-slate-700"
              >
                {SKILL_META[sId].icon}
                {SKILL_META[sId].name.slice(0, 2)}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 shrink-0">
            <DieView value={1} theme="P1" size="xxs" />
            <span>剩1加時</span>
          </span>
        </div>
      </div>
    </div>
  );

  if (asModal) {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        onClick={onCloseModal}
      >
        <div
          className="max-w-5xl w-full bg-[#F8FAFC] rounded-3xl shadow-2xl border border-slate-200 p-5 sm:p-6 my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white flex items-center justify-center text-lg shadow">
                🎲
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  10 秒睇明《三線骰局+ 3Dice+》
                </h2>
                <p className="text-xs text-slate-500 font-semibold">
                  點擊手牌再點空格（或直接拖曳）落子；R1、R2 可參考底部 2 張暗藏破局技預先設局！
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              className="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-xs sm:text-sm cursor-pointer"
            >
              ✕ 返回
            </button>
          </div>

          {tutorialCards}

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={onCloseModal}
              className="px-7 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base shadow-md cursor-pointer"
            >
              明白，繼續對局 ➔
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col items-center justify-center px-3 sm:px-6 py-5 sm:py-8">
      <div className="max-w-5xl w-full flex flex-col gap-4 sm:gap-5">
        {/* Hero Game Title */}
        <div className="text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2.5 mb-1.5">
            <DieView value={6} theme="P1" size="md" />
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-sky-500 to-emerald-500 text-white flex items-center justify-center text-2xl sm:text-3xl shadow-lg">
              🎲
            </div>
            <DieView value={6} theme="P2" size="md" />
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
              三線骰局<span className="text-emerald-600">+</span>{' '}
              <span className="text-indigo-600 font-extrabold">3Dice+</span>
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-black">
              V2.0 破局技能版
            </span>
          </div>
          <p className="text-xs sm:text-base font-bold text-slate-500 mt-1">
            三路奪二・2-3-4 暗骰佈局 ＋ R2 雙暗技同步破局對戰
          </p>
        </div>

        {/* Concise 3-Card Visual Tutorial */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1 mb-2 px-1">
            <span className="text-xs sm:text-sm font-black text-slate-700">
              📖 10 秒睇明 V2 新玩法
            </span>
            <span className="text-xs font-bold text-slate-400">
              💡 6 大破局技隨機暗派 2 張 · 落後方享有後手生效優勢
            </span>
          </div>
          {tutorialCards}
        </div>

        {/* Mode Selection & Timer Toggle */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                🚀 揀選模式即刻開波
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                對局中途亦可以隨時暫停或切換無計時模式
              </p>
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setUntimed(false)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  !untimed
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                ⏱️ 限時對戰 (每步 60 秒)
              </button>
              <button
                type="button"
                onClick={() => setUntimed(true)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                  untimed
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                ♾️ 無限時輕鬆玩
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() =>
                onOpenOnlineRoom
                  ? onOpenOnlineRoom(untimed)
                  : onStartGame('ONLINE', untimed)
              }
              className="group relative text-left p-4 sm:p-5 rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 to-teal-50 hover:border-emerald-600 hover:shadow-lg transition-all cursor-pointer active:scale-98"
            >
              <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                熱門連線
              </span>
              <div className="text-2xl sm:text-3xl mb-2">🌐</div>
              <div className="text-base sm:text-lg font-black text-slate-900 group-hover:text-emerald-700">
                網上好友連線
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                一人一部機異地對決！開 4 位房號或一鍵傳邀請連結即連即玩
              </p>
              <div className="mt-3 inline-block text-xs sm:text-sm font-black text-emerald-700">
                開房／入房 ➔
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStartGame('AI_EASY', untimed)}
              className="group text-left p-4 sm:p-5 rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 to-indigo-50/60 hover:border-indigo-500 hover:shadow-lg transition-all cursor-pointer active:scale-98"
            >
              <div className="text-2xl sm:text-3xl mb-2">🤖</div>
              <div className="text-base sm:text-lg font-black text-slate-900 group-hover:text-indigo-700">
                單人 vs 輕鬆 AI
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                節奏輕鬆友善，適合熟悉 2-3-4 出牌與 6 款破局技能效果
              </p>
              <div className="mt-3 inline-block text-xs sm:text-sm font-black text-indigo-600">
                立即開始 ➔
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStartGame('AI_STRATEGY', untimed)}
              className="group text-left p-4 sm:p-5 rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-sky-50/60 hover:border-indigo-600 hover:shadow-lg transition-all cursor-pointer active:scale-98"
            >
              <div className="text-2xl sm:text-3xl mb-2">🧠</div>
              <div className="text-base sm:text-lg font-black text-slate-900 group-hover:text-indigo-700">
                單人 vs 策略 AI
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                電腦會精算破局技能期望值、特殊地形與尾輪排陣，極具挑戰性
              </p>
              <div className="mt-3 inline-block text-xs sm:text-sm font-black text-indigo-600">
                挑戰高手 ➔
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStartGame('PASS_AND_PLAY', untimed)}
              className="group text-left p-4 sm:p-5 rounded-2xl border-2 border-rose-200 bg-gradient-to-br from-orange-50 to-rose-50/60 hover:border-rose-500 hover:shadow-lg transition-all cursor-pointer active:scale-98"
            >
              <div className="text-2xl sm:text-3xl mb-2">👥</div>
              <div className="text-base sm:text-lg font-black text-slate-900 group-hover:text-rose-600">
                同機雙人對戰
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                一部電腦或 iPad 兩人輪流暗放骰與暗選破局技，內建防偷看遮罩
              </p>
              <div className="mt-3 inline-block text-xs sm:text-sm font-black text-rose-600">
                雙人開局 ➔
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
