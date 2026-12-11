import React, { useState } from 'react';
import { ALL_SKILL_IDS, SKILL_META } from '../engine/skills';
import { SPECIAL_TERRAIN_POOL, TERRAIN_META } from '../engine/terrains';
import { DieValue, LaneState } from '../engine/types';
import { DieView } from './DieView';

interface RankReferenceDrawerProps {
  openMobile: boolean;
  onCloseMobile: () => void;
  lanes: [LaneState, LaneState, LaneState];
}

interface RankRow {
  stars: number;
  name: string;
  rule: string;
  example: DieValue[];
}

const RANK_ROWS: RankRow[] = [
  {
    stars: 8,
    name: '5 條',
    rule: '5 粒同點，比點數大小',
    example: [6, 6, 6, 6, 6],
  },
  {
    stars: 7,
    name: '4 條',
    rule: '只比 4 條，不比散牌',
    example: [5, 5, 5, 5, 2],
  },
  {
    stars: 6,
    name: '葫蘆 (3+2)',
    rule: '只比 3 條，不比對子',
    example: [4, 4, 4, 2, 2],
  },
  {
    stars: 5,
    name: '順子',
    rule: '2-3-4-5-6 > 1-2-3-4-5',
    example: [2, 3, 4, 5, 6],
  },
  {
    stars: 4,
    name: '3 條',
    rule: '只比 3 條，不比散牌',
    example: [3, 3, 3, 6, 1],
  },
  {
    stars: 3,
    name: '2 對',
    rule: '先比大對再比小對',
    example: [6, 6, 3, 3, 1],
  },
  {
    stars: 2,
    name: '1 對',
    rule: '只比對子，不比散牌',
    example: [5, 5, 6, 3, 1],
  },
  {
    stars: 1,
    name: '散牌',
    rule: '無對無順，比 5 粒總和',
    example: [1, 3, 4, 5, 6],
  },
];

const ReferenceContent: React.FC<{ lanes: [LaneState, LaneState, LaneState] }> = ({
  lanes,
}) => {
  const [showAllSkills, setShowAllSkills] = useState(true);
  const [showAllTerrains, setShowAllTerrains] = useState(false);
  const mysteryLane =
    lanes.find((l) => l.terrain !== 'NORMAL') ?? lanes.find((l) => l.isMystery);

  return (
    <div className="flex flex-col gap-2 text-slate-800">
      {/* Current Special Terrain Summary */}
      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/90">
        <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
          本局特殊地形
        </div>
        {mysteryLane && mysteryLane.terrainRevealed ? (
          <div className="mt-0.5">
            <div className="text-xs font-black text-slate-900 flex items-center gap-1">
              <span>{TERRAIN_META[mysteryLane.terrain].icon}</span>
              <span>{TERRAIN_META[mysteryLane.terrain].name}</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
              {TERRAIN_META[mysteryLane.terrain].shortRule}
            </p>
          </div>
        ) : (
          <div className="text-[11px] font-semibold text-indigo-700 mt-0.5 leading-snug">
            ✨ {mysteryLane?.title}為「?」，R1 後翻開
          </div>
        )}
      </div>

      {/* 6 Active Skills Quick Reference (so players can deduce opponent's possible skills!) */}
      <div className="border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setShowAllSkills((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-black text-slate-800 hover:text-emerald-700 py-0.5 cursor-pointer"
        >
          <span>⚡ 6 款破局技圖鑑</span>
          <span className="text-[10px] text-slate-400">
            {showAllSkills ? '▲' : '▼'}
          </span>
        </button>

        {showAllSkills && (
          <div className="mt-1.5 flex flex-col gap-1">
            {ALL_SKILL_IDS.map((sId) => {
              const meta = SKILL_META[sId];
              return (
                <div
                  key={sId}
                  className={`p-1.5 rounded-lg border text-[10px] ${meta.badgeClass}`}
                >
                  <div className="font-black">
                    {meta.icon} {meta.name}
                  </div>
                  <div className="opacity-90 mt-0.5 leading-tight font-medium">
                    {meta.shortDesc}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact 8 Ranks Cheat Sheet */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-xs font-black text-slate-800">
            牌型大小（大➔小）
          </h2>
          <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full">
            無副牌制
          </span>
        </div>

        <div className="flex flex-col gap-1">
          {RANK_ROWS.map((row) => (
            <div
              key={row.name}
              className="px-2 py-1.5 rounded-xl bg-white border border-slate-200/80"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-black text-slate-900">
                  {row.name}
                </span>
                <span className="text-[9px] font-black text-amber-500 tracking-tighter">
                  {'★'.repeat(row.stars)}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5 mb-1">
                {row.rule}
              </p>
              <div className="flex items-center gap-0.5">
                {row.example.map((val, idx) => (
                  <DieView
                    key={idx}
                    value={val}
                    theme={idx < 2 ? 'PUBLIC' : 'P1'}
                    size="xxs"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable 8 Special Terrains */}
      <div className="border-t border-slate-200 pt-1.5">
        <button
          type="button"
          onClick={() => setShowAllTerrains((v) => !v)}
          className="w-full flex items-center justify-between text-[11px] font-extrabold text-slate-600 hover:text-indigo-600 py-0.5 cursor-pointer"
        >
          <span>🗺️ 8 款地形圖鑑</span>
          <span>{showAllTerrains ? '▲' : '▼'}</span>
        </button>

        {showAllTerrains && (
          <div className="mt-1.5 flex flex-col gap-1">
            {SPECIAL_TERRAIN_POOL.map((tId) => {
              const meta = TERRAIN_META[tId];
              return (
                <div
                  key={tId}
                  className={`p-1.5 rounded-lg border text-[10px] ${meta.badgeStyle}`}
                >
                  <div className="font-extrabold">
                    {meta.icon} {meta.name}
                  </div>
                  <div className="opacity-90 mt-0.5 leading-tight">
                    {meta.fullDescription}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const RankReferenceDrawer: React.FC<RankReferenceDrawerProps> = ({
  openMobile,
  onCloseMobile,
  lanes,
}) => {
  return (
    <>
      <aside className="hidden xl:block w-52 2xl:w-56 shrink-0">
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3 sticky top-20 max-h-[calc(100vh-110px)] overflow-y-auto">
          <ReferenceContent lanes={lanes} />
        </div>
      </aside>

      {openMobile && (
        <div
          className="xl:hidden fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex justify-end"
          onClick={onCloseMobile}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-white shadow-2xl p-4 overflow-y-auto flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="font-black text-base text-slate-900">
                技能・牌型・地形圖鑑
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                ✕ 關閉
              </button>
            </div>
            <ReferenceContent lanes={lanes} />
          </div>
        </div>
      )}
    </>
  );
};
