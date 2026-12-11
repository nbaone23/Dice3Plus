import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { DieValue, PlayerId, RerollRecord } from '../engine/types';
import { DieView } from './DieView';

interface RerollModalProps {
  records: RerollRecord[];
  theme: PlayerId;
  isSuddenDeathReroll: boolean;
  onClose: () => void;
}

const FACES: DieValue[] = [1, 2, 3, 4, 5, 6];

export const RerollModal: React.FC<RerollModalProps> = ({
  records,
  theme,
  isSuddenDeathReroll,
  onClose,
}) => {
  const [stage, setStage] = useState<'ROLLING' | 'RESULT'>('ROLLING');
  const [spinTick, setSpinTick] = useState<number>(0);

  useEffect(() => {
    setStage('ROLLING');

    // Cycle random faces rapidly during the 680ms roll stage
    const spinInterval = window.setInterval(() => {
      setSpinTick((t) => t + 1);
    }, 75);

    const landTimer = window.setTimeout(() => {
      window.clearInterval(spinInterval);
      setStage('RESULT');
      soundEngine.playRevealFlip();
    }, 680);

    // Auto-close ~1.6s after result lands so dice return smoothly to hand
    const closeTimer = window.setTimeout(() => {
      onClose();
    }, 2350);

    return () => {
      window.clearInterval(spinInterval);
      window.clearTimeout(landTimer);
      window.clearTimeout(closeTimer);
    };
  }, [records, onClose]);

  return (
    <div
      onClick={() => {
        if (stage === 'RESULT') {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (stage === 'RESULT') onClose();
        }}
        className="max-w-xl w-full bg-white rounded-3xl shadow-2xl border-2 border-amber-300 p-6 sm:p-8 text-center animate-badge-pop"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs sm:text-sm font-black mb-2">
          <span>{isSuddenDeathReroll ? '⚡ 破和加時強制重擲' : '🎲 第 3 回合重擲'}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-1.5">
          {stage === 'ROLLING'
            ? '🎲 骰仔滾動中...'
            : isSuddenDeathReroll
            ? '✨ 第 10 粒破和骰重擲結果！'
            : '✨ 重擲結果出爐！'}
        </h2>

        <p className="text-sm sm:text-base text-slate-500 font-bold mb-6">
          {stage === 'ROLLING'
            ? '正在隨機擲出新點數...'
            : '以下係每粒骰仔由舊點數變成新點數嘅結果（1.5 秒後自動收回手牌）'}
        </p>

        {/* Side-by-side Before -> After Dice Cards */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mb-6">
          {records.map((rec, idx) => {
            const cyclingVal = FACES[(spinTick + idx * 2 + rec.fromValue) % 6];
            const displayNewVal =
              stage === 'ROLLING' ? cyclingVal : rec.toValue;
            const diff = rec.toValue - rec.fromValue;

            return (
              <div
                key={rec.dieId}
                className="px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center gap-2 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  {/* Old Die */}
                  <div className="flex flex-col items-center opacity-60 scale-90">
                    <span className="text-[11px] font-extrabold text-slate-500 mb-1">
                      原本
                    </span>
                    <DieView value={rec.fromValue} theme={theme} size="lg" />
                  </div>

                  <span className="text-2xl font-black text-amber-500 mt-4">
                    ➔
                  </span>

                  {/* New Rolled Die */}
                  <div className="flex flex-col items-center">
                    <span className="text-xs font-black text-amber-700 mb-3">
                      {stage === 'ROLLING' ? '擲緊...' : '新點數'}
                    </span>
                    <DieView
                      value={displayNewVal}
                      theme={theme}
                      size="xl"
                      rolling={stage === 'ROLLING'}
                      selected={stage === 'RESULT'}
                    />
                  </div>
                </div>

                {stage === 'RESULT' && (
                  <div
                    className={`mt-1 px-2.5 py-0.5 rounded-full text-xs sm:text-sm font-black ${
                      diff > 0
                        ? 'bg-emerald-100 text-emerald-800'
                        : diff === 0
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-indigo-100 text-indigo-800'
                    }`}
                  >
                    由 {rec.fromValue} 點 ➔ {rec.toValue} 點
                    {rec.fromValue === rec.toValue ? '（點數相同）' : ''}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {stage === 'RESULT' && (
          <button
            type="button"
            onClick={onClose}
            className="px-7 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm sm:text-base shadow cursor-pointer"
          >
            收到，繼續落子 ➔
          </button>
        )}
      </div>
    </div>
  );
};
