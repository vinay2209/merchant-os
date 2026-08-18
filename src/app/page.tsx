import Link from "next/link";
import { Brain, TrendingUp, ShieldAlert, Sparkles, MessageSquareText } from "lucide-react";

const FEATURES = [
  {
    icon: MessageSquareText,
    title: "Talk to your merchant network",
    body: "Ask \"why did activity fall this month?\" and the Analyst Agent queries live transaction data and explains the answer — state, service, and merchant-level.",
  },
  {
    icon: TrendingUp,
    title: "Opportunity Engine",
    body: "Continuously scans every merchant's transaction behaviour, service usage, and location to surface cross-sell, upsell, reactivation, credit, and partner opportunities.",
  },
  {
    icon: ShieldAlert,
    title: "Risk Agent",
    body: "Flags abnormal transaction behaviour, sudden spikes, and repeated failures before they become churn or fraud.",
  },
  {
    icon: Sparkles,
    title: "Four specialized agents",
    body: "Analyst, Merchant Growth, Risk, and Business Development agents — each grounded in your real seeded data, not a chatbot bolted onto a dashboard.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Brain size={20} className="text-brand" />
          MerchantOS
        </span>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Get started free
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16 text-center sm:py-24">
        <p className="mx-auto mb-4 inline-block rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium text-neutral-500 dark:border-neutral-800">
          Agentic Intelligence Platform for Distributed Retail &amp; Fintech Networks
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Every merchant, more active, more profitable, less likely to leave.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-neutral-500">
          MerchantOS turns raw merchant transaction data into intelligence, alerts,
          growth opportunities, and automated actions — with AI agents you can
          actually talk to.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Create free workspace
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Log in
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-1 gap-6 text-left sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800"
            >
              <Icon size={20} className="text-brand" />
              <h3 className="mt-3 font-medium">{title}</h3>
              <p className="mt-1 text-sm text-neutral-500">{body}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="mt-auto px-6 py-6 text-center text-xs text-neutral-400">
        MerchantOS — a portfolio prototype inspired by the merchant-network and
        payment infrastructure model of Pay1. Not affiliated with or endorsed by Pay1.
      </footer>
    </div>
  );
}
