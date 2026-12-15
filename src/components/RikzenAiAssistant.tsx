import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, RotateCcw, Send, X } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { formatWhatsAppUrl } from '../lib/validation';
import { WhatsAppBrandIcon } from './SocialBrandIcons';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedService?: string;
  enquirySummary?: string;
  suggestWhatsApp?: boolean;
  isError?: boolean;
}

const STARTER_PROMPTS = [
  'What services does RIKZEN offer?',
  'होटल या स्कूल सॉफ्टवेयर के बारे में बताएं',
  'Help me choose the right service',
  'Start a project enquiry',
];

const INITIAL_GREETING: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Namaste! I am RIKZEN AI. Ask me in English or हिन्दी about our websites, hotel/school/coaching software, or tell me what you want to build and I will guide you.',
};

export function RikzenAiAssistant() {
  const navigate = useNavigate();
  const { services, aiKnowledge, settings } = useSiteData();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim().slice(0, 800);
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setUnavailable(false);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context: {
            company: {
              companyName: settings.companyName,
              location: settings.location,
              whatsappNumber: settings.whatsappNumber,
              contactEmail: settings.contactEmail,
            },
            services: services.slice(0, 14).map((s) => ({
              title: s.title,
              sector: s.sector,
              shortDescription: s.shortDescription,
            })),
            knowledge: aiKnowledge.slice(0, 25).map((k) => ({
              question: k.question,
              answer: k.answer,
            })),
          },
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        recommendedService?: string;
        enquirySummary?: string;
        suggestWhatsApp?: boolean;
        error?: string;
        code?: string;
      };

      if (!response.ok || !data.reply) {
        setUnavailable(true);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content:
              data.error ||
              'RIKZEN AI is temporarily unavailable. You can reach us directly on WhatsApp or start a quote request below.',
            suggestWhatsApp: true,
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || '',
          recommendedService: data.recommendedService || '',
          enquirySummary: data.enquirySummary || '',
          suggestWhatsApp: Boolean(data.suggestWhatsApp),
        },
      ]);
    } catch {
      setUnavailable(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Could not reach RIKZEN AI right now. Please message us directly on WhatsApp or fill out our quick quote form.',
          suggestWhatsApp: true,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleOpenQuote = (service?: string, summary?: string) => {
    const params = new URLSearchParams();
    if (service) params.set('category', service);
    if (summary) params.set('details', summary);
    setOpen(false);
    navigate(`/request-quote${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleReset = () => {
    setMessages([INITIAL_GREETING]);
    setUnavailable(false);
  };

  const whatsappHref = formatWhatsAppUrl(
    settings.whatsappNumber,
    'Hello RIKZEN, I would like to discuss a website or software project.',
  );

  return (
    <>
      {/* Floating Action Stack: RIKZEN AI + Official Green WhatsApp Button */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open RIKZEN AI Assistant"
            className="inline-flex items-center gap-2.5 h-12 px-4 rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-lg border border-[#F472B6]/40 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
          >
            <Bot className="w-5 h-5 text-white shrink-0" />
            <span className="text-sm font-semibold whitespace-nowrap">RIKZEN AI</span>
          </button>
        )}

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with RIKZEN on WhatsApp"
          title="Chat on WhatsApp (+91 6299475970)"
          className="inline-flex items-center gap-2 h-12 px-3.5 sm:px-4 rounded-full bg-[#25D366] hover:bg-[#1fb958] text-white shadow-lg transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
        >
          <WhatsAppBrandIcon className="w-6 h-6 shrink-0" monochrome />
          <span className="hidden sm:inline text-sm font-semibold whitespace-nowrap">WhatsApp</span>
        </a>
      </div>

      {/* RIKZEN AI Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="RIKZEN AI Assistant"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[min(600px,calc(100vh-5rem))] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="h-0.5 w-full rikzen-accent-bar shrink-0" aria-hidden="true" />
          <div className="px-4 py-3.5 bg-[#0F172A] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#2563EB]/25 border border-[#F472B6]/40 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-[#F472B6]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-white truncate">RIKZEN AI</h2>
                <p className="text-[11px] text-slate-300 truncate">
                  English &amp; हिन्दी · Project Guide
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                aria-label="Reset conversation"
                className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close RIKZEN AI"
                className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-slate-50/70">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : msg.isError
                          ? 'bg-amber-50 border border-amber-200 text-slate-800 rounded-bl-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Interactive Suggestions from RIKZEN AI */}
                  {!isUser &&
                    (msg.recommendedService || msg.enquirySummary || msg.suggestWhatsApp) && (
                      <div className="mt-2 flex flex-wrap gap-2 max-w-[92%]">
                        {(msg.recommendedService || msg.enquirySummary) && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenQuote(msg.recommendedService, msg.enquirySummary)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#E63946] hover:bg-[#D12C39] transition-colors cursor-pointer"
                          >
                            <span>
                              {msg.recommendedService
                                ? `Start Quote: ${msg.recommendedService}`
                                : 'Open Project Quote Form'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {msg.suggestWhatsApp && (
                          <a
                            href={formatWhatsAppUrl(
                              settings.whatsappNumber,
                              msg.recommendedService
                                ? `Hello RIKZEN, I chatted with RIKZEN AI about ${msg.recommendedService}.`
                                : 'Hello RIKZEN, I would like to discuss a project.',
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:border-[#25D366] transition-colors"
                          >
                            <WhatsAppBrandIcon className="w-4 h-4 shrink-0" />
                            <span>Chat on WhatsApp</span>
                          </a>
                        )}
                      </div>
                    )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-white border border-slate-200 px-4 py-3 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}

            {/* Starter Prompts (shown before user sends first message) */}
            {messages.length === 1 && !sending && (
              <div className="pt-1 flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 px-3 py-2 rounded-lg transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Fallback Contact Shortcuts when AI is unavailable */}
            {unavailable && (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-xs">
                <p className="font-semibold text-slate-900">Direct Contact Options</p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/request-quote"
                    onClick={() => setOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700"
                  >
                    Request a Quote
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setOpen(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50"
                  >
                    Contact Page
                  </Link>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={800}
              disabled={sending}
              placeholder="Ask in English or हिन्दी..."
              aria-label="Message RIKZEN AI"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length === 0}
              aria-label="Send message"
              className="w-10 h-10 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
