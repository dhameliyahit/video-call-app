import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Lock, X } from 'lucide-react';

const QUICK_EMOJIS = ['👋', '😂', '❤️', '🔥', '👏', '👍'];

export default function ChatDrawer({
  isOpen,
  onClose,
  messages,
  isDataChannelOpen,
  isRemoteTyping,
  remoteName,
  onSendMessage,
  onTyping,
  onClearChat,
}) {
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isRemoteTyping, isOpen]);

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    const ok = onSendMessage(draft);
    if (ok) {
      setDraft('');
      onTyping(false);
    }
  }

  return (
    <aside className="w-full sm:w-88 lg:w-96 h-full flex flex-col bg-[#0C1020]/95 backdrop-blur-2xl border-l border-white/10 z-30 animate-screen-enter">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm text-white flex items-center gap-1.5">
            Meeting Chat
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
          </h3>
          <p className="text-[11px] text-slate-400">
            {isDataChannelOpen
              ? 'Private chat · Clears when meeting ends'
              : 'Waiting for your friend to join...'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              title="Clear messages"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/[0.06] transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 text-slate-500">
            <div className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-3">
              <Lock className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Say hello to <span className="text-white font-medium">{remoteName || 'your guest'}</span>.
              Messages stay only in this meeting and are never saved.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const mine = msg.sender === 'local';
          return (
            <div
              key={msg.id}
              className={`flex flex-col animate-msg-pop ${mine ? 'items-end' : 'items-start'}`}
            >
              <span className="text-[10px] text-slate-500 mb-1 px-1">
                {mine ? 'You' : msg.senderName} ·{' '}
                {new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <div
                className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words shadow-sm ${
                  mine
                    ? 'bg-gradient-to-br from-violet-600 to-sky-500 text-white rounded-br-sm'
                    : 'bg-white/[0.07] text-slate-100 rounded-bl-sm border border-white/[0.08]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {isRemoteTyping && (
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white/[0.06] border border-white/[0.08] text-xs text-slate-300">
            <span className="text-[11px] text-slate-400 mr-1">{remoteName || 'Guest'}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-sky-300 animate-typing-dot" />
            <span
              className="w-1.5 h-1.5 rounded-full bg-sky-300 animate-typing-dot"
              style={{ animationDelay: '0.15s' }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full bg-sky-300 animate-typing-dot"
              style={{ animationDelay: '0.3s' }}
            />
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Emojis */}
      <div className="px-3 pt-2 flex items-center gap-1.5 overflow-x-auto">
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            disabled={!isDataChannelOpen}
            onClick={() => onSendMessage(emoji)}
            className="px-2.5 py-1 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] disabled:opacity-35 text-sm transition cursor-pointer"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          disabled={!isDataChannelOpen}
          onChange={(e) => {
            setDraft(e.target.value);
            onTyping(e.target.value.length > 0);
          }}
          onBlur={() => onTyping(false)}
          placeholder={isDataChannelOpen ? 'Write a message...' : 'Waiting for connection...'}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!isDataChannelOpen || !draft.trim()}
          className="p-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 hover:brightness-110 disabled:opacity-35 text-white transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
