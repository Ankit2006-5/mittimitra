"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Leaf, MessageCircle, Sprout, TrendingUp } from "lucide-react";
import { useApp } from "./AppProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { dict, user } = useApp();

  if (!user || !user.onboarded) return null;

  const items = [
    { href: "/", label: dict.nav.home, icon: Home },
    { href: "/soil", label: dict.nav.mySoil, icon: Sprout },
    { href: "/recommend", label: dict.nav.whatToApply, icon: Leaf },
    { href: "/ask", label: dict.nav.askAi, icon: MessageCircle },
    { href: "/trends", label: dict.nav.history, icon: TrendingUp },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="no-print fixed bottom-2 left-2 right-2 z-40 mx-auto max-w-4xl rounded-3xl border border-emerald-900/15 bg-white/95 p-1.5 shadow-xl shadow-emerald-950/15 backdrop-blur-md dark:border-emerald-800 dark:bg-[#0f1f14]/95"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-center text-xs font-extrabold transition ${
                active
                  ? "bg-gradient-to-b from-emerald-600 to-green-800 text-white shadow-md"
                  : "text-slate-700 hover:bg-emerald-50 dark:text-slate-200 dark:hover:bg-emerald-950/60"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="line-clamp-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
