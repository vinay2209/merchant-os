"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  LayoutDashboard,
  Store,
  Sparkles,
  ShieldAlert,
  Megaphone,
  MessageSquareText,
  Building2,
  Upload,
  Settings,
  ReceiptText,
  Radar,
  Code2,
} from "lucide-react";

const LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/agents", label: "Agent Chat", icon: MessageSquareText },
  { href: "/dashboard/merchants", label: "Merchants", icon: Store },
  { href: "/dashboard/opportunities", label: "Opportunities", icon: Sparkles },
  { href: "/dashboard/risk", label: "Risk Alerts", icon: ShieldAlert },
  { href: "/dashboard/reconciliation", label: "Reconciliation", icon: ReceiptText },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/dashboard/radar", label: "Opportunity Radar", icon: Radar },
  { href: "/dashboard/bd", label: "BD Explorer", icon: Building2 },
  { href: "/dashboard/developer", label: "Developer", icon: Code2 },
  { href: "/dashboard/import", label: "Import Data", icon: Upload },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-3">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/dashboard" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={clsx(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-brand text-white"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900"
            )}
          >
            <Icon size={16} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
