import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Bot, User, Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import { sendEcoBotMessage } from '../services/api';
import { AppSettings, ChatMessage, WasteRecord } from '../types';

interface EcoBotChatProps {
  messages: ChatMessage[];
  onUpdateMessages: (messages: ChatMessage[]) => void;
  settings: AppSettings;
  records: WasteRecord[];
  primaryColor: string;
  onDemoStepAdvance?: (step: number) => void;
}

const SUGGESTED_QUESTIONS = [
  'How do I recycle plastic bottles?',
  'Which waste belongs in the green bin?',
  'Can cardboard be reused?',
  'How should electronic waste be handled?',
  'What is the difference between reusable and recyclable?',
];

export const EcoBotChat: React.FC<EcoBotChatProps> = ({
  messages,
  onUpdateMessages,
  settings,
  records,
  primaryColor,
  onDemoStepAdvance,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const statsSummary = records.length > 0
    ? `${records.length} logged items (${records.filter((r) => r.recyclable).length} recyclable). Recent categories: ${Array.from(new Set(records.slice(0, 5).map((r) => r.category))).join(', ')}.`
    : 'No waste records saved yet.';

  const sendMessageText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setErrorMessage(null);
    setLastFailedPrompt(null);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onUpdateMessages(nextHistory);
    setInput('');
    setIsSending(true);
    onDemoStepAdvance?.(6);

    try {
      const reply = await sendEcoBotMessage({
        message: trimmed,
        history: messages,
        localGuidelines: settings.localGuidelines,
        statsSummary,
      });

      const botMsg: ChatMessage = {
        id: `msg-${Date.now()}-b`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
      };

      onUpdateMessages([...nextHistory, botMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach EcoBot right now.';
      setErrorMessage(msg);
      setLastFailedPrompt(trimmed);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageText(input);
  };

  const handleClearChat = () => {
    onUpdateMessages([]);
    setErrorMessage(null);
    setLastFailedPrompt(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">EcoBot — AI Recycling Assistant</h1>
          <p className="mt-1 text-sm text-slate-600">
            Ask practical questions about waste segregation, plastic recycling, composting, e-waste safety, and reuse ideas.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClearChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Suggested Questions Sidebar */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-800" />
            <h2 className="text-sm font-semibold text-slate-900">Suggested Questions</h2>
          </div>
          <div className="space-y-2">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                onClick={() => void sendMessageText(question)}
                disabled={isSending}
                className="w-full text-left px-3.5 py-2.5 text-sm text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-950 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
            EcoBot uses your configured local guidelines and never recommends unsafe disposal for batteries, chemicals, or electronics.
          </p>
        </div>

        {/* Chat Thread */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col h-[580px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">Ask EcoBot Anything About Recycling</h3>
                <p className="text-sm text-slate-500">
                  Pick a suggested prompt on the left or type your own question below to start a conversation.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                    style={msg.role === 'user' ? { backgroundColor: primaryColor } : undefined}
                  >
                    <p>{msg.content}</p>
                    <p
                      className={`mt-1.5 text-[11px] tabular-nums ${
                        msg.role === 'user' ? 'text-emerald-100' : 'text-slate-400'
                      }`}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {isSending && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-600 inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-800" />
                  EcoBot is thinking...
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-sm text-red-900 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    onClick={() => void sendMessageText(lastFailedPrompt)}
                    className="text-xs font-semibold text-red-800 underline shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask EcoBot about waste sorting, e-waste, plastics, or reuse..."
              disabled={isSending}
              className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              style={{ backgroundColor: isSending || !input.trim() ? undefined : primaryColor }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isSending || !input.trim()
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'text-white hover:opacity-95 cursor-pointer'
              }`}
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
