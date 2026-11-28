import { apiFetch } from '../utils/apiClient';
import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import type { BcsSubject } from '../types/bcs';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface SubjectAiTutorProps {
  subject: BcsSubject;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function SubjectAiTutor({ subject }: SubjectAiTutorProps) {
  const [threadsBySubject, setThreadsBySubject] = useState<Record<string, ChatMessage[]>>(() => {
    try {
      const saved = window.localStorage.getItem('bcsman_ai_threads_v1');
      return saved ? JSON.parse(saved) as Record<string, ChatMessage[]> : {};
    } catch {
      return {};
    }
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceLang, setVoiceLang] = useState<'bn-BD' | 'en-US'>('bn-BD');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechSessionRef = useRef(0);

  const messages = threadsBySubject[subject.id] ?? [];

  useEffect(() => {
    try {
      window.localStorage.setItem('bcsman_ai_threads_v1', JSON.stringify(threadsBySubject));
    } catch {
      // Keep the conversation usable when local storage is unavailable.
    }
  }, [threadsBySubject]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [subject.id]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    speechSessionRef.current += 1;
    const session = speechSessionRef.current;
    const chunks = text.split(/(?<=[.!?।])\s+/).flatMap((sentence) => {
      const clean = sentence.trim();
      if (!clean) return [];
      if (clean.length <= 170) return [clean];
      const parts: string[] = [];
      for (let index = 0; index < clean.length; index += 170) parts.push(clean.slice(index, index + 170));
      return parts;
    });
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((voice) => voice.lang.toLowerCase() === voiceLang.toLowerCase()) ||
      voices.find((voice) => voice.lang.toLowerCase().startsWith(voiceLang.slice(0, 2).toLowerCase()));
    let index = 0;
    const speakNext = () => {
      if (session !== speechSessionRef.current) return;
      if (index >= chunks.length) {
        setIsSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = voiceLang;
      utterance.rate = 0.94;
      utterance.pitch = 1;
      if (preferred) utterance.voice = preferred;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        if (session !== speechSessionRef.current) return;
        index += 1;
        speakNext();
      };
      utterance.onerror = () => {
        if (session === speechSessionRef.current) setIsSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    };
    if (chunks.length > 0) speakNext();
  };

  const stopSpeaking = () => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const currentHistory = threadsBySubject[subject.id] ?? [];
    const nextHistory: ChatMessage[] = [...currentHistory, { role: 'user', text: trimmed }];

    setThreadsBySubject((prev) => ({ ...prev, [subject.id]: nextHistory }));
    setInput('');
    setLoading(true);
    setError(null);

    const notesSummary = subject.keyNotes
      .map((n) => `${n.title}: ${n.points.join(' ')}`)
      .join('\n');

    try {
      const resp = await apiFetch('/api/gemini/subject-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectNameBn: subject.nameBn,
          subjectNameEn: subject.nameEn,
          subjectNotesSummary: notesSummary,
          question: trimmed,
          history: currentHistory,
          replyLanguage: voiceLang === 'en-US' ? 'en' : 'bn',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI Subject Tutor request failed.');
      }
      const reply = String(data.answer || '');
      setThreadsBySubject((prev) => ({
        ...prev,
        [subject.id]: [...nextHistory, { role: 'model', text: reply }],
      }));
      if (autoSpeak && reply) {
        speakText(reply);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Subject Tutor.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVoiceTalk = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setError(
        'Voice input is not supported in this browser. Type your question below and click Send to chat with the AI Subject Tutor.'
      );
      return;
    }

    setError(null);
    const recognition = new SpeechRec();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (transcript) {
        setInput(transcript);
        void sendMessage(transcript);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setError('Microphone permission was denied. Please allow mic access or type your question.');
      } else if (event.error !== 'aborted') {
        setError(`Voice capture error (${event.error}). You can type your question directly.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <section
      aria-labelledby="subject-ai-tutor-heading"
      className="glass-panel premium-enter rounded-2xl p-6 dark:border-slate-800"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Subject AI Voice &amp; Chat Tutor
          </p>
          <h3
            id="subject-ai-tutor-heading"
            className="mt-0.5 font-bangla text-lg font-bold text-slate-900 dark:text-white"
          >
            {subject.nameBn} — AI-এর সাথে কথা বলুন ও চ্যাট করুন
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Voice and AI reply language"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value as 'bn-BD' | 'en-US')}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="bn-BD">বাংলা (Bangla)</option>
            <option value="en-US">English</option>
          </select>

          <button
            type="button"
            onClick={() => {
              if (autoSpeak) stopSpeaking();
              setAutoSpeak((s) => !s);
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              autoSpeak
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {autoSpeak ? 'Auto-Speak On' : 'Auto-Speak Off'}
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="min-h-[36px] rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
            >
              Stop Audio
            </button>
          )}
        </div>
      </div>

      {/* Conversation Area */}
      <div className="my-4 max-h-[380px] min-h-[180px] space-y-3 overflow-y-auto rounded-xl bg-slate-50/70 p-3 pr-2 dark:bg-slate-950/50">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="font-bangla text-xs font-medium text-slate-600 dark:text-slate-300">
              এই বিষয়ের যেকোনো টপিক নিয়ে কথা বলতে মাইক্রোফোন বাটনে চাপ দিন অথবা নিচের প্রশ্ন থেকে শুরু করুন:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {subject.starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left font-bangla text-xs text-slate-800 transition-colors hover:border-emerald-600/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-xl p-3.5 font-bangla text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'ml-auto max-w-[85%] bg-emerald-700 text-white'
                  : 'mr-auto max-w-[92%] border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
              }`}
            >
              <div>{msg.text}</div>
              {msg.role === 'model' && (
                <button
                  type="button"
                  onClick={() => speakText(msg.text)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  শুনুন (Listen)
                </button>
              )}
            </div>
          ))
        )}
        {loading && <div className="mr-auto flex max-w-[82%] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"><Loader2 className="h-4 w-4 animate-spin text-emerald-600" /> উত্তর তৈরি হচ্ছে…</div>}
      </div>

      {isListening && (
        <div className="mb-3 rounded-lg border border-emerald-600/40 bg-emerald-50 px-3.5 py-2 font-bangla text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          শুনছি... {subject.nameBn} বিষয়ে আপনার প্রশ্নটি বলুন।
        </div>
      )}

      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Voice Talk + Text Chat Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex flex-wrap items-center gap-2.5"
      >
        <button
          type="button"
          onClick={handleToggleVoiceTalk}
          aria-label={isListening ? 'Stop voice input' : `Talk with AI about ${subject.nameEn}`}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
            isListening
              ? 'border-red-600 bg-red-600 text-white'
              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />}
          {isListening ? 'Stop Mic' : 'কথা বলুন'}
        </button>

        <label htmlFor={`subject-chat-${subject.id}`} className="sr-only">
          Chat about {subject.nameEn}
        </label>
        <input
          id={`subject-chat-${subject.id}`}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`${subject.nameBn} নিয়ে প্রশ্ন লিখুন বা কথা বলুন...`}
          className="min-h-[44px] flex-1 min-w-[180px] rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 shrink-0"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send
        </button>
      </form>
    </section>
  );
}
