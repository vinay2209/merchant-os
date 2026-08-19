"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import { BarChart3, TrendingUp, ShieldAlert, Building2, Send, Loader2, Bot } from "lucide-react";
import type { AgentContext } from "@/lib/agents/types";

type Message = {
  role: "user" | "assistant";
  content: string;
  agent?: "analyst" | "growth" | "risk" | "bd";
};

const AGENT_META = {
  analyst: { label: "Analyst Agent", icon: BarChart3, color: "text-blue-600 bg-blue-100 dark:bg-blue-950 dark:text-blue-400" },
  growth: { label: "Merchant Growth Agent", icon: TrendingUp, color: "text-green-600 bg-green-100 dark:bg-green-950 dark:text-green-400" },
  risk: { label: "Risk Agent", icon: ShieldAlert, color: "text-red-600 bg-red-100 dark:bg-red-950 dark:text-red-400" },
  bd: { label: "Business Development Agent", icon: Building2, color: "text-purple-600 bg-purple-100 dark:bg-purple-950 dark:text-purple-400" },
} as const;

const QUICK_PROMPTS = [
  "Why did merchant activity fall this month?",
  "Which states are performing best?",
  "Show me the top 20 merchants to contact",
  "Any risk alerts?",
  "Show cross-sell and reactivation opportunities",
  "Research growth opportunities among Indian fintech companies",
];

function AgentsPageInner() {
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      agent: "analyst",
      content:
        "Ask me anything about your merchant network — activity trends, top merchants to contact, risk alerts, or business-development opportunities. Try one of the prompts below to see the four agents in action.",
    },
  ]);
  const [input, setInput] = useState("");
  const [context, setContext] = useState<AgentContext>({});
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoSentRef = useRef(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/agents/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, context }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessages((m) => [...m, { role: "assistant", content: json.error || "Something went wrong." }]);
      } else {
        setMessages((m) => [...m, { role: "assistant", content: json.reply, agent: json.agent }]);
        setContext(json.context || {});
      }
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Couldn't reach the agent layer. Check your connection and try again." }]);
    } finally {
      setLoading(false);
    }
  }

  // Explainable KPIs: Overview links here with ?q=<question> — send it once
  // automatically instead of making the user retype it.
  useEffect(() => {
    const q = searchParams.get("q");
    if (q && !autoSentRef.current) {
      autoSentRef.current = true;
      send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col">
      <div>
        <h1 className="text-xl font-semibold">Agent Chat</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Four specialized agents — Analyst, Merchant Growth, Risk, and Business Development — grounded in your
          real seeded/imported data.
        </p>
      </div>

      <div ref={scrollRef} className="mt-4 flex-1 space-y-4 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        {messages.map((m, i) => (
          <div key={i} className={clsx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={clsx("max-w-[85%] rounded-lg px-4 py-2.5 text-sm whitespace-pre-wrap", m.role === "user" ? "bg-brand text-white" : "bg-neutral-100 dark:bg-neutral-800")}>
              {m.role === "assistant" && m.agent && (
                <div className={clsx("mb-1.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium", AGENT_META[m.agent].color)}>
                  {(() => {
                    const Icon = AGENT_META[m.agent].icon;
                    return <Icon size={12} />;
                  })()}
                  {AGENT_META[m.agent].label}
                </div>
              )}
              <div>{m.content}</div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <Bot size={14} />
            <Loader2 size={14} className="animate-spin" />
            thinking…
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => send(p)}
            disabled={loading}
            className="rounded-full border border-neutral-300 px-3 py-1 text-xs text-neutral-600 hover:border-brand hover:text-brand disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-400"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='e.g. "Why should we contact Merchant #1301?" or "Create a reactivation campaign"'
          className="flex-1 rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-brand dark:border-neutral-700"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex items-center gap-1.5 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
        >
          <Send size={14} />
          Send
        </button>
      </form>
    </div>
  );
}

export default function AgentsPage() {
  return (
    <Suspense>
      <AgentsPageInner />
    </Suspense>
  );
}
