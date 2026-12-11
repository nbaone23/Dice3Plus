import React from 'react';
import { DieValue } from '../engine/types';

export type DieTheme = 'P1' | 'P2' | 'PUBLIC' | 'HIDDEN';

export interface DieViewProps {
  value: DieValue;
  theme: DieTheme;
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'public' | 'lg' | 'xl';
  locked?: boolean;
  selected?: boolean;
  skillTargetable?: boolean;
  skillSelected?: boolean;
  skillModified?: boolean;
  invalidated?: boolean;
  droppedInSuddenDeath?: boolean;
  chosenInSuddenDeath?: boolean;
  wildTarget?: DieValue;
  rerollFrom?: DieValue;
  newlyRevealed?: boolean;
  placingIn?: boolean;
  rolling?: boolean;
  draggingOrigin?: boolean;
  interactive?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  title?: string;
}

export const DieView: React.FC<DieViewProps> = ({
  value,
  theme,
  size = 'md',
  locked = false,
  selected = false,
  skillTargetable = false,
  skillSelected = false,
  skillModified = false,
  invalidated = false,
  droppedInSuddenDeath = false,
  chosenInSuddenDeath = false,
  wildTarget,
  rerollFrom,
  newlyRevealed = false,
  placingIn = false,
  rolling = false,
  draggingOrigin = false,
  interactive = false,
  onClick,
  onPointerDown,
  title,
}) => {
  const sizeConfig = {
    xxs: {
      box: 'w-[18px] h-[18px] rounded-[5px]',
      num: 'text-[11px] font-black leading-none',
      showDots: false,
      dot: '',
    },
    xs: {
      box: 'w-7 h-7 rounded-lg',
      num: 'text-sm font-black leading-none',
      showDots: true,
      dot: 'w-1 h-1',
    },
    sm: {
      box: 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl',
      num: 'text-lg sm:text-xl font-black leading-none',
      showDots: true,
      dot: 'w-1 h-1',
    },
    md: {
      box: 'w-8 h-8 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl',
      num: 'text-base sm:text-[28px] font-black leading-none',
      showDots: true,
      dot: 'w-1 h-1 sm:w-1.5 sm:h-1.5',
    },
    public: {
      box: 'w-10 h-10 sm:w-[68px] sm:h-[68px] md:w-[74px] md:h-[74px] rounded-xl sm:rounded-2xl',
      num: 'text-xl sm:text-[36px] md:text-[40px] font-black leading-none',
      showDots: true,
      dot: 'w-1 h-1 sm:w-[7px] sm:h-[7px]',
    },
    lg: {
      box: 'w-12 h-12 sm:w-16 sm:h-16 rounded-2xl',
      num: 'text-2xl sm:text-[34px] font-black leading-none',
      showDots: true,
      dot: 'w-1.5 h-1.5',
    },
    xl: {
      box: 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl',
      num: 'text-4xl sm:text-5xl font-black leading-none',
      showDots: true,
      dot: 'w-1.5 h-1.5 sm:w-2 sm:h-2',
    },
  }[size];

  const isWildActive = wildTarget !== undefined && value === 1 && !invalidated;

  let surfaceClass = '';
  let numColorClass = '';
  let dotColorClass = '';

  if (theme === 'HIDDEN') {
    surfaceClass =
      'bg-gradient-to-br from-slate-200 to-slate-300 border-2 border-slate-300 text-slate-500 shadow-inner';
    numColorClass = 'text-slate-400';
    dotColorClass = 'bg-slate-400';
  } else if (invalidated) {
    surfaceClass =
      'bg-slate-100 border-2 border-slate-300 opacity-50 grayscale shadow-none';
    numColorClass = 'text-slate-400';
    dotColorClass = 'bg-slate-400';
  } else if (theme === 'P1') {
    surfaceClass =
      'bg-gradient-to-b from-sky-500 to-indigo-600 border-2 border-indigo-700/40 shadow-[0_4px_10px_rgba(79,70,229,0.28)]';
    numColorClass = isWildActive ? 'text-amber-300' : 'text-white drop-shadow-sm';
    dotColorClass = isWildActive ? 'bg-amber-300' : 'bg-sky-100/95';
  } else if (theme === 'P2') {
    surfaceClass =
      'bg-gradient-to-b from-orange-500 to-rose-600 border-2 border-rose-700/40 shadow-[0_4px_10px_rgba(244,63,94,0.28)]';
    numColorClass = isWildActive ? 'text-amber-200' : 'text-white drop-shadow-sm';
    dotColorClass = isWildActive ? 'bg-amber-200' : 'bg-orange-100/95';
  } else {
    surfaceClass =
      'bg-white border-2 border-slate-300 shadow-[0_3px_8px_rgba(15,23,42,0.08)]';
    if (isWildActive) {
      numColorClass = 'text-amber-600';
      dotColorClass = 'bg-amber-500';
    } else if (value === 1 || value === 4) {
      numColorClass = 'text-rose-600';
      dotColorClass = 'bg-rose-500';
    } else if (value === 6) {
      numColorClass = 'text-amber-600';
      dotColorClass = 'bg-amber-500';
    } else {
      numColorClass = 'text-slate-900';
      dotColorClass = 'bg-slate-700';
    }
  }

  const ringClass = skillSelected
    ? 'ring-4 ring-emerald-500 ring-offset-2 -translate-y-1 scale-105 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
    : selected
    ? 'ring-4 ring-amber-400 ring-offset-2 -translate-y-1.5 scale-105'
    : skillTargetable
    ? 'ring-2 ring-amber-400 ring-offset-1 cursor-pointer hover:scale-105 hover:ring-4'
    : chosenInSuddenDeath
    ? 'ring-4 ring-emerald-400 ring-offset-1'
    : '';

  const droppedClass = droppedInSuddenDeath
    ? 'opacity-35 scale-90 saturate-50'
    : '';

  const originClass = draggingOrigin ? 'opacity-30 scale-95' : '';
  const cursorClass = skillTargetable || skillSelected
    ? 'cursor-pointer transition-all duration-150 select-none'
    : interactive
    ? 'cursor-grab active:cursor-grabbing hover:-translate-y-1 transition-all duration-150 select-none touch-none'
    : 'select-none transition-all duration-150';

  return (
    <div
      onClick={onClick}
      onPointerDown={onPointerDown}
      title={title}
      className={`relative inline-flex flex-col items-center justify-center shrink-0 ${sizeConfig.box} ${surfaceClass} ${ringClass} ${droppedClass} ${originClass} ${cursorClass} ${
        placingIn ? 'animate-opponent-place' : rolling ? 'animate-dice-roll' : ''
      } ${
        isWildActive
          ? 'ring-2 ring-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.55)]'
          : skillModified
          ? 'ring-2 ring-emerald-400 ring-offset-1 shadow-[0_4px_14px_rgba(16,185,129,0.45)]'
          : newlyRevealed
          ? 'ring-2 ring-amber-400 ring-offset-1 shadow-[0_4px_14px_rgba(245,158,11,0.42)]'
          : ''
      }`}
    >
      {theme === 'HIDDEN' ? (
        <span className="text-sm sm:text-base font-black text-slate-400">?</span>
      ) : (
        <>
          <span
            className={`tabular-nums tracking-tight ${sizeConfig.num} ${numColorClass} ${
              sizeConfig.showDots ? '-mt-0.5' : ''
            }`}
          >
            {value}
          </span>

          {sizeConfig.showDots && (
            <div className="flex items-center justify-center gap-0.5 mt-0.5 px-1">
              {Array.from({ length: value }).map((_, idx) => (
                <span
                  key={idx}
                  className={`rounded-full ${sizeConfig.dot} ${dotColorClass}`}
                />
              ))}
            </div>
          )}
        </>
      )}

      {invalidated && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[88%] h-1 bg-rose-500/85 -rotate-45 rounded-full" />
        </div>
      )}

      {rerollFrom !== undefined && !locked && (
        <span
          className="pointer-events-none absolute -top-2 -left-2 px-1.5 py-0.5 rounded-full bg-slate-900 text-amber-300 font-black text-[10px] leading-none shadow border border-amber-400 whitespace-nowrap z-10"
          title={`剛由 ${rerollFrom} 點重擲為 ${value} 點`}
        >
          {rerollFrom}➔{value}
        </span>
      )}

      {skillModified && (
        <span
          className="pointer-events-none absolute -top-2 -left-2 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white font-black text-[9px] sm:text-[10px] leading-none shadow border border-white whitespace-nowrap z-10"
          title="剛被破局技能改動嘅骰仔"
        >
          技
        </span>
      )}

      {!skillModified && newlyRevealed && (rerollFrom === undefined || locked) && (
        <span
          className="pointer-events-none absolute -top-2 -left-2 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[9px] sm:text-[10px] leading-none shadow border border-white whitespace-nowrap z-10"
          title="對手本回合新放出的骰仔"
        >
          新
        </span>
      )}

      {isWildActive && (
        <span
          className="pointer-events-none absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] sm:text-[11px] leading-none shadow border border-amber-200 whitespace-nowrap z-10"
          title={`一生萬物百搭：1 化身為 ${wildTarget}`}
        >
          1➔{wildTarget}
        </span>
      )}

      {locked && theme !== 'PUBLIC' && theme !== 'HIDDEN' && (
        <span
          className="pointer-events-none absolute -bottom-1.5 -right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-slate-800 text-white flex items-center justify-center shadow border border-white"
          title="已公開鎖定"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-2.5 h-2.5 sm:w-3 sm:h-3">
            <path
              fillRule="evenodd"
              d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      )}
    </div>
  );
};
