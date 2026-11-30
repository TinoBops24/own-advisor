"use client";

// "Ask about your result": a collapsible chat beside the results (a bottom sheet on phones).
// Answers come from POST /ask; each can point back to the result sections it draws on

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ChevronRight, MessageCircle, PanelRightClose, Sparkles } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import {
  ChatComposer,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
  ChatSendButton,
} from "@astryxdesign/core/Chat";
import { Token } from "@astryxdesign/core/Token";
import { AskAnswer, AskSource, AskTurn, ask } from "@/lib/api-client";

const SOURCE_LABELS: Record<AskSource, string> = {
  verdict: "Your recommendation",
  checks: "Quick checks",
  dayone: "Cash on day one",
  monthly: "Monthly costs",
  payoff: "When buying pays off",
  rates: "If rates go up",
  loan: "Your home loan",
  factors: "How we weighed it up",
};

export const STARTERS = [
  "Why did I get this result?",
  "Where do the once-off costs come from?",
  "What happens if interest rates go up?",
  "How was my score worked out?",
];

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; answer: AskAnswer; generated: boolean };

// Scroll the results to a section and ring it briefly
function cite(section: AskSource) {
  const el = document.querySelector<HTMLElement>(`[data-sec="${section}"]`);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  el.classList.add("is-cited");
  window.setTimeout(() => el.classList.remove("is-cited"), 2600);
}

function Answer({ answer, generated }: { answer: AskAnswer; generated: boolean }) {
  return (
    <div className="flex flex-col gap-3 text-[15px] leading-[23px] text-forest-ink">
      {answer.text.split(/\n{2,}/).map((para) => (
        <p key={para}>{para}</p>
      ))}
      {answer.working.length > 0 && (
        <dl className="rounded-xl bg-forest-canvas px-3.5 py-1">
          {answer.working.map((row, i) => (
            <div
              key={`${row.label}-${i}`}
              className={`flex justify-between gap-3 py-1.5 text-sm ${
                row.total ? "border-t-2 border-forest-ink font-extrabold" : i > 0 ? "border-t border-forest-line" : ""
              }`}
            >
              <dt>{row.label}</dt>
              <dd className="whitespace-nowrap font-semibold tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {answer.sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm text-forest-muted">
          <span>From your results:</span>
          {answer.sources.map((source) => (
            <Token
              key={source}
              size="sm"
              color="green"
              label={SOURCE_LABELS[source]}
              icon={<ArrowDown className="h-3 w-3" aria-hidden="true" />}
              onClick={() => cite(source)}
            />
          ))}
        </div>
      )}
      <p className="text-xs text-forest-muted">
        {generated
          ? "Explained by AI from your figures. It doesn't change your result."
          : "Worked out from your figures by the app."}
      </p>
    </div>
  );
}

export default function ResultsChat({
  sessionId,
  open,
  onOpenChange,
  request,
}: {
  sessionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // A question sent from elsewhere on the page (an "Ask" button); a new id sends it
  request: { id: number; text: string } | null;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const handled = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  const lastQuestionRef = useRef<HTMLDivElement>(null);

  // While waiting, show the question and the "reading" line at the bottom;
  // once the answer lands, bring its question to the top so a long answer reads from its start
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const question = lastQuestionRef.current;
    const top =
      busy || !question
        ? log.scrollHeight
        : question.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 12;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    log.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }, [messages, busy, open]);

  async function send(raw: string) {
    const question = raw.trim().slice(0, 500);
    if (!question || busy) return;
    const history: AskTurn[] = messages.map((m) =>
      m.role === "user" ? { role: "user", content: m.text } : { role: "assistant", content: m.answer.text }
    );
    setMessages((list) => [...list, { id: nextId.current++, role: "user", text: question }]);
    setDraft("");
    setError(null);
    setBusy(true);
    try {
      const reply = await ask(sessionId, question, history);
      setMessages((list) => [
        ...list,
        { id: nextId.current++, role: "assistant", answer: reply.answer, generated: reply.generated },
      ]);
    } catch {
      setError("Couldn't get an answer just now. Check your connection and try again.");
      setDraft(question);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (request && request.id !== handled.current) {
      handled.current = request.id;
      void send(request.text);
    }
    // send reads the latest state; only a new request should trigger it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  if (!open)
    return (
      <div className="fixed bottom-5 right-5 z-40" style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}>
        <Button
          className="results-glass-primary"
          label="Ask about your result"
          variant="primary"
          size="lg"
          elevation="med"
          icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onOpenChange(true)}
        />
      </div>
    );

  return (
    <aside
      aria-label="Ask about your result"
      onKeyDown={(e) => e.key === "Escape" && onOpenChange(false)}
      className="results-glass-panel chat-in fixed inset-x-0 bottom-0 z-40 flex h-[78dvh] flex-col overflow-hidden rounded-t-2xl border border-forest-line lg:sticky lg:inset-auto lg:top-6 lg:z-auto lg:h-[clamp(29rem,37vw,37rem)] lg:w-[28%] lg:max-w-[26rem] lg:flex-none lg:rounded-2xl"
    >
      <header className="flex flex-none items-start justify-between gap-3 border-b border-forest-line px-5 py-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-forest-ink">Ask about your result</h2>
          <p className="mt-0.5 text-sm text-forest-muted">Plain-language answers, using only your figures.</p>
        </div>
        <Button
          className="results-glass-control"
          label="Close the chat"
          variant="ghost"
          isIconOnly
          icon={<PanelRightClose className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onOpenChange(false)}
        />
      </header>

      <div
        ref={logRef}
        className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4"
        role="log"
        aria-live="polite"
        aria-busy={busy}
      >
        {/* Welcome and suggestions, shown until the first question */}
        {messages.length === 0 && !busy && (
          <div className="flex flex-col gap-4">
            <ChatMessage sender="assistant">
              <ChatMessageBubble variant="ghost">
                <span className="flex gap-2 text-[15px] leading-[23px] text-forest-ink">
                  <Sparkles className="mt-1 h-4 w-4 flex-none text-forest-700" aria-hidden="true" />
                  I can explain any figure on this page in plain language and show how it was worked out. What would
                  you like to know?
                </span>
              </ChatMessageBubble>
            </ChatMessage>
            <div className="grid gap-2.5" aria-label="Suggested questions">
              {STARTERS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="results-glass-control flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-forest-ink"
                  onClick={() => void send(q)}
                >
                  {q}
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-forest-700" />
                </button>
              ))}
            </div>
          </div>
        )}
        <ChatMessageList isStreaming={busy} gap={4} align="top">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={m.id} ref={i >= messages.length - 2 ? lastQuestionRef : undefined}>
                <ChatMessage sender="user">
                  <ChatMessageBubble>{m.text}</ChatMessageBubble>
                </ChatMessage>
              </div>
            ) : (
              <ChatMessage key={m.id} sender="assistant">
                <ChatMessageBubble variant="ghost">
                  <Answer answer={m.answer} generated={m.generated} />
                </ChatMessageBubble>
              </ChatMessage>
            )
          )}
          {busy && (
            <ChatMessage sender="assistant">
              <ChatMessageBubble variant="ghost">
                <span className="text-sm text-forest-muted">Reading your figures…</span>
              </ChatMessageBubble>
            </ChatMessage>
          )}
        </ChatMessageList>
      </div>

      <div className="flex-none px-4 pb-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}>
        <ChatComposer
          className="results-glass-composer"
          sendButton={<ChatSendButton className="results-glass-primary" />}
          value={draft}
          onChange={setDraft}
          onSubmit={(value) => void send(value)}
          placeholder="Ask about any figure, e.g. why Buy?"
          isDisabled={busy}
          density="compact"
          status={error ? { type: "error", message: error } : undefined}
        />
        <p className="mt-2 text-xs text-forest-muted">AI can get things wrong. Your result itself comes from fixed rules.</p>
      </div>
    </aside>
  );
}
