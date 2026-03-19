'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { getToken } from '@/lib/supabase/client';
import {
  streamChat, streamFileUpload, approveHITL, getMessages,
  submitFeedback, getDoctorSummary, downloadSummaryAsPDF, downloadSummaryAsWord,
} from '@/lib/api/chat';
import { useChatStore } from '@/lib/stores/chatStore';
import { useSessionStore } from '@/lib/stores/sessionStore';
import { useLangStore } from '@/lib/stores/langStore';
import { Message } from '@/lib/types/chat';
import {
  Send, AlertTriangle, Shield, ThumbsUp, ThumbsDown,
  Loader2, Zap, Paperclip, FileText, Mic, MicOff,
  ClipboardList, X, Download,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ChatSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [listening, setListening] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    streamingContent, isStreaming, currentStep,
    hitlRequired, hitlReason, emergencyDetected,
    tokensUsed, costUsd,
    handleAgentEvent, startStreaming, resetChat, clearHITL,
  } = useChatStore();

  const { sessions, addSession, updateSessionTitle } = useSessionStore();
  const { t, lang } = useLangStore();

  const scroll = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  const loadMessages = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const result = await getMessages(sessionId, token);
      setMessages(result.messages || []);
    } catch (e) {
      console.error('Failed to load messages:', e);
    }
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    setMessages([]);
    setLoading(true);
    loadMessages().finally(() => setLoading(false));
  }, [sessionId, loadMessages]);

  useEffect(() => { scroll(); }, [messages, streamingContent]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height =
        `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  useEffect(() => {
    if (!sessionId) return;
    const exists = sessions.find(s => s.id === sessionId);
    if (!exists) {
      addSession({
        id: sessionId,
        user_id: '',
        title: 'New Conversation',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
  }, [sessionId]);

  const onTitleUpdate = useCallback((sid: string, title: string) => {
    updateSessionTitle(sid, title);
  }, [updateSessionTitle]);

  const handleSend = useCallback(async () => {
    if ((!input.trim() && !uploadFile) || isStreaming) return;
    const token = await getToken();
    if (!token) return;

    if (uploadFile) {
      const fileName = uploadFile.name;
      setMessages(p => [...p, {
        id: `tmp-${Date.now()}`,
        session_id: sessionId, user_id: '',
        role: 'user', content: `📎 Uploaded: ${fileName}`,
        tool_calls: [], agent_steps: [],
        tokens_used: 0, cost_usd: 0, model_used: '',
        risk_level: 'low', hitl_triggered: false,
        created_at: new Date().toISOString(),
      }]);
      setUploadFile(null);
      startStreaming();
      try {
        for await (const event of streamFileUpload(uploadFile, sessionId, token, lang)) {
          handleAgentEvent(event, onTitleUpdate);
          if (event.type === 'done') {
            await loadMessages();
            resetChat();
          }
        }
      } catch (e) {
        console.error(e);
        resetChat();
        toast.error('File upload failed. Please try again.');
      }
      return;
    }

    const userMsg = input.trim();
    setInput('');

    setMessages(p => [...p, {
      id: `tmp-${Date.now()}`,
      session_id: sessionId, user_id: '',
      role: 'user', content: userMsg,
      tool_calls: [], agent_steps: [],
      tokens_used: 0, cost_usd: 0, model_used: '',
      risk_level: 'low', hitl_triggered: false,
      created_at: new Date().toISOString(),
    }]);

    startStreaming();

    try {
      for await (const event of streamChat(userMsg, sessionId, token, lang)) {
        handleAgentEvent(event, onTitleUpdate);
        if (event.type === 'done') {
          await loadMessages();
          resetChat();
        }
      }
    } catch (e) {
      console.error(e);
      resetChat();
      toast.error('Message failed. Please try again.');
    }
  }, [input, uploadFile, isStreaming, sessionId, lang, loadMessages, onTitleUpdate]);

  const handleVoice = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Voice input not supported in this browser');
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SR();
    const langMap: Record<string, string> = {
      sw: 'sw-TZ', fr: 'fr-FR', ar: 'ar-SA', zh: 'zh-CN',
      ko: 'ko-KR', ja: 'ja-JP', hi: 'hi-IN', de: 'de-DE',
      es: 'es-ES', pt: 'pt-BR', ru: 'ru-RU', tr: 'tr-TR',
      it: 'it-IT', vi: 'vi-VN', th: 'th-TH', id: 'id-ID',
    };
    recognition.lang = langMap[lang] || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setInput(prev => prev ? `${prev} ${transcript}` : transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error('Voice recognition failed');
    };
    recognition.start();
  };

  const handleDoctorSummary = async () => {
    setSummaryOpen(true);
    setSummaryLoading(true);
    const token = await getToken();
    if (!token) return;
    try {
      const result = await getDoctorSummary(sessionId, token);
      setSummary(result.summary || '');
    } catch (e) {
      toast.error('Failed to generate summary');
    } finally {
      setSummaryLoading(false);
    }
  };

  const SUGGESTIONS = [
    "I've had a headache for 3 days",
    "Is ibuprofen safe with my blood pressure medication?",
    "I'm feeling anxious and can't sleep",
    "What are symptoms of malaria?",
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden relative">

      {/* Status Bar */}
      {(tokensUsed > 0 || isStreaming) && (
        <div
          className="flex items-center gap-4 px-4 py-1.5 text-xs border-b flex-shrink-0"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          {isStreaming && currentStep && (
            <span className="flex items-center gap-1.5 text-indigo-400">
              <Loader2 className="w-3 h-3 animate-spin" />
              {currentStep}
            </span>
          )}
          {tokensUsed > 0 && (
            <span className="flex items-center gap-1 ml-auto">
              <Zap className="w-3 h-3" />
              {tokensUsed} tokens · ${costUsd.toFixed(4)}
            </span>
          )}
        </div>
      )}

      {/* Emergency Banner */}
      {emergencyDetected && (
        <div
          className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0"
          style={{ borderColor: 'rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.1)' }}
        >
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-300">{t('emergency')}</p>
            <p className="text-xs text-red-400">{t('emergencyText')}</p>
          </div>
        </div>
      )}

      {/* HITL Panel */}
      {hitlRequired && (
        <div
          className="flex items-center justify-between gap-4 px-4 py-3 border-b flex-shrink-0"
          style={{ borderColor: 'rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.1)' }}
        >
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <p className="text-sm text-amber-300">{hitlReason}</p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={async () => {
                const tk = await getToken();
                if (tk) await approveHITL(sessionId, true, tk);
                clearHITL();
              }}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium rounded-lg transition-colors"
            >
              {t('approve')}
            </button>
            <button
              onClick={async () => {
                const tk = await getToken();
                if (tk) await approveHITL(sessionId, false, tk);
                clearHITL();
              }}
              className="px-3 py-1.5 border text-gray-300 text-xs rounded-lg transition-colors hover:bg-white/5"
              style={{ borderColor: 'var(--border)' }}
            >
              {t('reject')}
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">

        {loading && (
          <div className="flex justify-center pt-10">
            <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center pb-10 animate-fade-in">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-4"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}
            >
              🏥
            </div>
            <h3 className="font-semibold mb-1" style={{ color: 'var(--text)' }}>
              {t('howCanIHelp')}
            </h3>
            <p className="text-sm max-w-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              {t('describeSymptoms')}
            </p>
            <div className="grid grid-cols-2 gap-2 max-w-sm w-full">
              {SUGGESTIONS.map(q => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="p-2.5 text-left text-xs rounded-xl transition-all hover:text-white"
                  style={{
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border)',
                    background: 'var(--surface)',
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={msg.id || index}
            className={`flex animate-slide-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`px-4 py-3 ${msg.role === 'user' ? 'message-user' : 'message-assistant'}`}
              style={{ maxWidth: '72%' }}
            >
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1.5 mb-2">
                  <div
                    className="w-5 h-5 rounded flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                    style={{ background: '#6366f1' }}
                  >
                    M
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t('appName')}
                  </span>
                  {msg.risk_level && msg.risk_level !== 'low' && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full badge-${msg.risk_level}`}>
                      {msg.risk_level}
                    </span>
                  )}
                </div>
              )}

              <p
                className="text-sm leading-relaxed whitespace-pre-wrap"
                style={{ color: msg.role === 'user' ? 'white' : 'var(--text)' }}
              >
                {msg.content}
              </p>

              {msg.role === 'assistant' && (
                <div
                  className="flex items-center gap-2 mt-2 pt-2"
                  style={{ borderTop: '1px solid var(--border)' }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {msg.tokens_used || 0} tokens
                  </span>
                  <div className="flex-1" />
                  <button
                    onClick={async () => {
                      const tk = await getToken();
                      if (tk) await submitFeedback({ message_id: msg.id, session_id: sessionId, rating: 5 }, tk);
                      toast.success('Thanks!');
                    }}
                    className="p-1 hover:text-green-400 transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <ThumbsUp className="w-3 h-3" />
                  </button>
                  <button
                    onClick={async () => {
                      const tk = await getToken();
                      if (tk) await submitFeedback({ message_id: msg.id, session_id: sessionId, rating: 1 }, tk);
                      toast.success('Thanks!');
                    }}
                    className="p-1 hover:text-red-400 transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <ThumbsDown className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Streaming bubble */}
        {isStreaming && streamingContent && (
          <div className="flex justify-start animate-slide-up">
            <div className="message-assistant px-4 py-3" style={{ maxWidth: '72%' }}>
              <div className="flex items-center gap-1.5 mb-2">
                <div
                  className="w-5 h-5 rounded flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: '#6366f1' }}
                >
                  M
                </div>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {t('appName')}
                </span>
              </div>
              <p className="text-sm leading-relaxed typing-cursor" style={{ color: 'var(--text)' }}>
                {streamingContent}
              </p>
            </div>
          </div>
        )}

        {/* Typing dots */}
        {isStreaming && !streamingContent && (
          <div className="flex justify-start">
            <div className="message-assistant px-4 py-3">
              <div className="flex gap-1 items-center">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* File preview */}
      {uploadFile && (
        <div
          className="mx-4 mb-2 px-3 py-2 rounded-xl flex items-center gap-2 flex-shrink-0"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
          <span className="flex-1 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
            {uploadFile.name}
          </span>
          <button onClick={() => setUploadFile(null)}>
            <X
              className="w-3.5 h-3.5 hover:text-red-400 transition-colors"
              style={{ color: 'var(--text-muted)' }}
            />
          </button>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 flex-shrink-0">
        <div className="flex items-end gap-2 p-3 rounded-2xl input-area">
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png,.txt,.csv"
            onChange={e => e.target.files?.[0] && setUploadFile(e.target.files[0])}
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="p-1.5 rounded-lg transition-colors hover:text-indigo-300 flex-shrink-0"
            style={{ color: 'var(--text-muted)' }}
            title={t('uploadFile')}
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={t('typeMessage')}
            rows={1}
            className="flex-1 bg-transparent text-sm resize-none focus:outline-none leading-relaxed"
            style={{ color: 'var(--text)', maxHeight: '120px' }}
          />

          <button
            onClick={handleVoice}
            className="p-1.5 rounded-lg transition-colors flex-shrink-0"
            style={{ color: listening ? '#f87171' : 'var(--text-muted)' }}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            onClick={handleSend}
            disabled={(!input.trim() && !uploadFile) || isStreaming}
            className="p-2 rounded-xl text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}
          >
            {isStreaming
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Send className="w-4 h-4" />
            }
          </button>
        </div>

        <div className="flex items-center justify-between mt-2 px-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.5 }}>
            {t('disclaimer')}
          </p>
          {messages.length > 1 && (
            <button
              onClick={handleDoctorSummary}
              className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition-colors flex-shrink-0 ml-2"
            >
              <ClipboardList className="w-3 h-3" />
              {t('doctorSummary')}
            </button>
          )}
        </div>
      </div>

      {/* Doctor Summary Modal */}
      {summaryOpen && (
        <div
          className="absolute inset-0 flex items-center justify-center z-50 p-4"
          style={{ background: 'rgba(0,0,0,0.75)' }}
        >
          <div
            className="w-full max-w-lg rounded-2xl p-6 animate-slide-up"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              maxHeight: '80vh',
              overflowY: 'auto',
            }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-4">
              <h3
                className="font-semibold flex items-center gap-2"
                style={{ color: 'var(--text)' }}
              >
                <ClipboardList className="w-4 h-4 text-indigo-400" />
                {t('doctorSummary')}
              </h3>
              <button onClick={() => setSummaryOpen(false)}>
                <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            {/* Summary Content */}
            {summaryLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              </div>
            ) : (
              <pre
                className="text-sm leading-relaxed whitespace-pre-wrap mb-6"
                style={{ color: 'var(--text)', fontFamily: 'inherit' }}
              >
                {summary}
              </pre>
            )}

            {/* Action Buttons */}
            {!summaryLoading && summary && (
              <div className="space-y-2">

                {/* Download as PDF */}
                <button
                  onClick={() => downloadSummaryAsPDF(summary, sessionId)}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}
                >
                  <Download className="w-4 h-4" />
                  Download as PDF
                </button>

                {/* Download as Word */}
                <button
                  onClick={() => downloadSummaryAsWord(summary, sessionId)}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' }}
                >
                  <Download className="w-4 h-4" />
                  Download as Word (.doc)
                </button>

                {/* Copy to clipboard */}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(summary);
                    toast.success('Copied to clipboard!');
                  }}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all hover:bg-white/[0.07] flex items-center justify-center gap-2"
                  style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}
                >
                  <ClipboardList className="w-4 h-4" />
                  Copy to clipboard
                </button>

              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}