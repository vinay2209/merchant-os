"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";

export function MobileNav({ orgName }: { orgName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sm:hidden">
      <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900">
        <Menu size={20} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="w-64 overflow-y-auto bg-white dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-4 dark:border-neutral-800">
              <div>
                <div className="text-lg font-semibold tracking-tight">MerchantOS</div>
                <div className="mt-0.5 truncate text-xs text-neutral-500">{orgName}</div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900">
                <X size={18} />
              </button>
            </div>
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
          <button aria-label="Close menu overlay" className="flex-1 bg-black/40" onClick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
