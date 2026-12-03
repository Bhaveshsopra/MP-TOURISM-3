import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { api } from '../lib/api';
import type { ChatMessage, LanguageCode } from '../types/mp';

interface Props {
  language: LanguageCode;
  isOpen: boolean;
  onToggle: () => void;
  onSelectPlace: (placeId: string) => void;
}

const QUICK_PROMPTS = [
  'Plan a 3-day Khajuraho & Orchha heritage trip',
  'Kanha vs Bandhavgarh — which tiger reserve suits families?',
  'इंदौर और उज्जैन में शुद्ध शाकाहारी स्थानीय व्यंजन बताएं',
  'Best monsoon waterfalls and offbeat places in MP',
];

export function MpMitraChat({ language, isOpen, onToggle, onSelectPlace }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        language === 'hi'
          ? 'नमस्ते! मैं MP Mitra हूँ — मध्य प्रदेश का आपका व्यक्तिगत यात्रा साथी। आप हिंदी, English या Hinglish में किसी भी धरोहर, जंगल सफारी, बजट या स्थानीय व्यंजन के बारे में पूछ सकते हैं।'
          : 'Namaste! I am MP Mitra, your Madhya Pradesh travel companion. Ask me in English, Hindi, or Hinglish about UNESCO monuments, tiger reserves, routes, local cuisine, festivals, or safety.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOutput, setVoiceOutput] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await api.chatMitra(
        trimmed,
        nextHistory.map((m) => ({ role: m.role, content: m.content })),
        language
      );
      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        citations: res.citations,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);

      if (voiceOutput && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(res.reply.slice(0, 420));
        utter.lang = /[\u0900-\u097F]/.test(res.reply) ? 'hi-IN' : 'en-IN';
        window.speechSynthesis.speak(utter);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach MP Mitra right now. Please try again.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(transcript);
      }
    };
    rec.start();
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        aria-label="Open MP Mitra AI Travel Assistant"
        className="inline-flex items-center gap-2 rounded-full bg-[#123C32] px-4 py-3 text-xs font-semibold text-[#FAF7F0] shadow-lg transition-transform hover:scale-[1.02] dark:bg-[#E9A23B] dark:text-[#0D2928] whitespace-nowrap"
      >
        <MessageCircle className="h-4 w-4" />
        <span>MP Mitra</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="MP Mitra AI Travel Companion"
      className="fixed bottom-4 right-4 z-50 flex h-[560px] max-h-[82vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-[#252B28]/15 bg-[#FAF7F0] text-[#252B28] shadow-2xl dark:border-[#FAF7F0]/15 dark:bg-[#101F1D] dark:text-[#F4EFE6]"
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-[#123C32] px-4 py-3.5 text-[#FAF7F0]">
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#E9A23B]" />
            <h2 className="font-display text-base font-semibold">MP Mitra</h2>
          </div>
          <p className="text-[11px] text-[#FAF7F0]/75">English · हिन्दी · Hinglish Companion</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              if (voiceOutput && 'speechSynthesis' in window) window.speechSynthesis.cancel();
              setVoiceOutput((v) => !v);
            }}
            aria-label={voiceOutput ? 'Mute voice replies' : 'Enable voice replies'}
            className="rounded-lg p-1.5 hover:bg-white/10"
          >
            {voiceOutput ? <Volume2 className="h-4 w-4 text-[#E9A23B]" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            onClick={onToggle}
            aria-label="Close MP Mitra"
            className="rounded-lg p-1.5 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#123C32] text-[#FAF7F0] dark:bg-[#E9A23B] dark:text-[#0D2928]'
                  : 'border border-[#252B28]/10 bg-white text-[#252B28] dark:border-[#FAF7F0]/10 dark:bg-[#162926] dark:text-[#F4EFE6]'
              }`}
            >
              {msg.content}
            </div>
            {msg.citations && msg.citations.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {msg.citations.map((c) => (
                  <button
                    key={c.placeId}
                    onClick={() => onSelectPlace(c.placeId)}
                    className="text-[11px] font-medium text-[#123C32] underline underline-offset-2 hover:text-[#BD684B] dark:text-[#E9A23B]"
                  >
                    {c.name} ({c.district})
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="text-xs text-[#252B28]/60 dark:text-[#F4EFE6]/60">
            MP Mitra is consulting the Madhya Pradesh catalog…
          </div>
        )}

        {messages.length <= 1 && (
          <div className="space-y-1.5 pt-2">
            <p className="text-[11px] text-[#252B28]/55 dark:text-[#F4EFE6]/55">Suggested questions:</p>
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                onClick={() => sendMessage(qp)}
                className="block w-full rounded-lg border border-[#252B28]/10 bg-white/80 px-3 py-2 text-left text-xs transition-colors hover:bg-[#EDE5D8] dark:border-[#FAF7F0]/10 dark:bg-[#162926] dark:hover:bg-[#1E3531]"
              >
                {qp}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-[#252B28]/10 bg-white p-3 dark:border-[#FAF7F0]/10 dark:bg-[#12221F]"
      >
        <button
          type="button"
          onClick={handleVoiceInput}
          aria-label="Voice input"
          title="Speak in English or Hindi"
          className={`rounded-lg p-2 transition-colors ${
            listening
              ? 'bg-[#BD684B] text-white'
              : 'text-[#252B28]/70 hover:bg-[#EDE5D8] dark:text-[#F4EFE6]/70 dark:hover:bg-[#19302C]'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English, हिन्दी, or Hinglish..."
          className="flex-1 bg-transparent text-xs focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="rounded-lg bg-[#123C32] p-2 text-[#FAF7F0] disabled:opacity-40 dark:bg-[#E9A23B] dark:text-[#0D2928]"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void) | null;
  start: () => void;
}
