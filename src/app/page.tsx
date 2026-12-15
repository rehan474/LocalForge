import React from 'react';
import { getAllTools } from '@/registry/tool-registry';
import AdBanner from '@/components/monetization/AdBanner';
import ToolDirectory from '@/components/shared/ToolDirectory';
import { Shield, Cpu, Lock, Wrench, Command } from 'lucide-react';

export default function HomePage() {
  const tools = getAllTools();
  const stats = [
    { icon: Wrench, value: `${tools.length} utilities`, label: 'Developer · Media · PDF', tone: 'text-indigo-400' },
    { icon: Lock, value: '0 bytes', label: 'Uploaded to any cloud', tone: 'text-emerald-400' },
    { icon: Cpu, value: 'On-device', label: 'Web Workers + browser APIs', tone: 'text-violet-400' },
    { icon: Command, value: 'Cmd + K', label: 'Jump to any tool instantly', tone: 'text-amber-400' },
  ];

  return (
    <main className="py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-10">
        <section className="relative text-center space-y-6 max-w-4xl mx-auto pt-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-medium">
            <Shield className="w-3.5 h-3.5" />
            <span>Privacy command centre · 100% in-browser execution</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden />
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
            Your private files{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
              never leave your browser.
            </span>
          </h1>

          <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Traditional online converters upload your PDFs, photos and production tokens to remote
            servers. <strong className="text-slate-200 font-semibold">LocalForge</strong> runs every
            tool locally on your hardware — instant, unlimited, and offline-ready. Star favourites,
            pick up recent tools, or press <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-mono text-slate-300">⌘K</kbd> to jump anywhere.
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
            {stats.map((stat) => (
              <div key={stat.label} className="lf-glow p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur flex items-center gap-3">
                <stat.icon className={`w-5 h-5 shrink-0 ${stat.tone}`} />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{stat.value}</div>
                  <div className="text-[10px] text-slate-500 leading-snug">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <AdBanner slotId="home-leaderboard" />
        <ToolDirectory tools={tools} />
      </div>
    </main>
  );
}
