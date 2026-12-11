import React, { useState } from 'react';
import { ConnectionStatus, OnlineRole } from '../network/peerSession';

interface OnlineRoomModalProps {
  status: ConnectionStatus;
  role: OnlineRole | null;
  roomCode: string;
  errorMessage?: string;
  initialJoinCode?: string;
  untimedMode: boolean;
  onToggleUntimed: (untimed: boolean) => void;
  onCreateRoom: (hostName: string) => void;
  onJoinRoom: (code: string, guestName: string) => void;
  onCancel: () => void;
}

export const OnlineRoomModal: React.FC<OnlineRoomModalProps> = ({
  status,
  role,
  roomCode,
  errorMessage,
  initialJoinCode = '',
  untimedMode,
  onToggleUntimed,
  onCreateRoom,
  onJoinRoom,
  onCancel,
}) => {
  const [nickname, setNickname] = useState<string>('');
  const [joinInput, setJoinInput] = useState<string>(initialJoinCode);
  const [copied, setCopied] = useState<boolean>(false);

  const inviteUrl =
    typeof window !== 'undefined' && roomCode
      ? `${window.location.origin}${window.location.pathname}?room=${roomCode}`
      : '';

  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback prompt if clipboard API is restricted
      window.prompt('請複製以下邀請連結傳俾朋友：', inviteUrl);
    }
  };

  const isWaitingHost =
    role === 'HOST' &&
    (status === 'CREATING_ROOM' || status === 'WAITING_FOR_GUEST');
  const isJoiningGuest = role === 'GUEST' && status === 'JOINING_ROOM';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-2xl border-2 border-slate-200 p-5 sm:p-7 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-2xl shadow">
              🌐
            </span>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                異地網上好友連線對戰
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-semibold">
                一人一部手機／iPad／電腦 · 點對點即時同步暗骰對決
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs sm:text-sm cursor-pointer shrink-0 whitespace-nowrap"
          >
            ✕ 返回
          </button>
        </div>

        {/* Error / Disconnect Alert */}
        {errorMessage && (status === 'ERROR' || status === 'DISCONNECTED') && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 text-sm font-bold flex items-center justify-between gap-2">
            <span>⚠️ {errorMessage}</span>
          </div>
        )}

        {/* Waiting Room View for Host */}
        {isWaitingHost ? (
          <div className="text-center py-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-black mb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span>
                {status === 'CREATING_ROOM'
                  ? '正在向連線伺服器註冊房號...'
                  : '房間已開啟！等待好友加入中...'}
              </span>
            </div>

            <div className="text-sm font-bold text-slate-500 mb-2">
              告訴好友輸入以下 4 位數房號：
            </div>

            {/* Big 4-Digit Room Code */}
            <div className="flex items-center justify-center gap-2.5 sm:gap-3 my-3">
              {roomCode.split('').map((ch, idx) => (
                <span
                  key={idx}
                  className="w-14 h-16 sm:w-16 sm:h-20 rounded-2xl bg-indigo-50 border-2 border-indigo-300 text-indigo-700 font-black text-3xl sm:text-4xl flex items-center justify-center shadow-sm tabular-nums"
                >
                  {ch}
                </span>
              ))}
            </div>

            {/* One-Click Copy Invite Link */}
            {status === 'WAITING_FOR_GUEST' && (
              <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs sm:text-sm font-extrabold text-slate-700 mb-2">
                  或者直接發送邀請連結（朋友一撳即自動入房，免打房號）：
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-600 font-mono select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`px-5 py-2.5 rounded-xl font-black text-sm text-white shadow transition-all cursor-pointer shrink-0 ${
                      copied
                        ? 'bg-emerald-600'
                        : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {copied ? '✅ 已複製連結！' : '📋 複製邀請連結'}
                  </button>
                </div>
              </div>
            )}

            <p className="text-xs text-slate-400 font-semibold mt-4">
              請保持此畫面開啟，好友一連上就會自動進入戰場開局！
            </p>
          </div>
        ) : (
          /* Create or Join Selection View */
          <div className="flex flex-col gap-5">
            {/* Nickname Input */}
            <div>
              <label className="block text-xs sm:text-sm font-black text-slate-700 mb-1.5">
                你嘅顯示名稱（選填）
              </label>
              <input
                type="text"
                maxLength={12}
                placeholder="例如：阿明（留空會自動用預設名稱）"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none text-sm sm:text-base font-bold text-slate-900"
              />
            </div>

            {/* Direct Invited Room Banner if opened via `?room=XXXX` */}
            {initialJoinCode ? (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-400 text-center">
                <div className="text-xs sm:text-sm font-black text-emerald-700 mb-1">
                  🎉 你收到好友嘅對戰邀請！
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 mb-4">
                  目標房號：<span className="text-emerald-700">#{joinInput}</span>
                </div>
                <button
                  type="button"
                  disabled={isJoiningGuest || !joinInput.trim()}
                  onClick={() =>
                    onJoinRoom(joinInput, nickname.trim() || '連線好友 (P2)')
                  }
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-lg shadow-lg cursor-pointer active:scale-98 disabled:opacity-50"
                >
                  {isJoiningGuest ? '⏳ 正在連線入房...' : `🚀 立即加入房間 #${joinInput}`}
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Option A: Create Room (Host) */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 border-2 border-indigo-200 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-base sm:text-lg font-black text-indigo-950 mb-1">
                    🏠 我要開房（做房主）
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium">
                    自動產生 4 位房號與邀請連結，傳俾朋友一撳即開打
                  </p>

                  {/* Host Timer Toggle */}
                  <div className="mt-3 flex items-center gap-1.5 bg-white p-1 rounded-xl border border-indigo-100">
                    <button
                      type="button"
                      onClick={() => onToggleUntimed(false)}
                      className={`flex-1 py-1 rounded-lg text-xs font-black cursor-pointer ${
                        !untimedMode
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      ⏱️ 限時 (每步60秒)
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleUntimed(true)}
                      className={`flex-1 py-1 rounded-lg text-xs font-black cursor-pointer ${
                        untimedMode
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      ♾️ 無計時
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isJoiningGuest}
                  onClick={() =>
                    onCreateRoom(nickname.trim() || '房主 (P1)')
                  }
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm sm:text-base shadow cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  ＋ 建立新對戰房間
                </button>
              </div>

              {/* Option B: Enter 4-Digit Room Code (Guest) */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border-2 border-emerald-200 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-base sm:text-lg font-black text-emerald-950 mb-1">
                    🔑 輸入房號加入
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mb-2.5">
                    輸入朋友提供嘅 4 位數字房號直接連線
                  </p>

                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="輸入 4 位房號"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-emerald-300 focus:border-emerald-600 focus:outline-none text-center text-lg font-black tracking-widest text-slate-900 tabular-nums"
                  />
                </div>

                <button
                  type="button"
                  disabled={isJoiningGuest || !joinInput.trim()}
                  onClick={() =>
                    onJoinRoom(joinInput, nickname.trim() || '連線好友 (P2)')
                  }
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base shadow cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isJoiningGuest ? '⏳ 連線中...' : '🚀 加入好友房間'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
