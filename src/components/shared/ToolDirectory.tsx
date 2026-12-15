'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ToolDefinition, ToolCategory } from '@/registry/types';
import {
  Search, Braces, ImageDown, FileStack, KeyRound, ArrowRightLeft, Shield, QrCode,
  FileText, Zap, ArrowUpRight, X, Star, Clock3, Cpu,
} from 'lucide-react';
import { FAVOURITES_KEY, RECENT_KEY, recordRecentTool } from './RecordRecent';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Braces, ImageDown, FileStack, KeyRound, ArrowRightLeft, Shield, QrCode, FileText,
};

const CATEGORY_LABEL: Record<ToolCategory, string> = {
  developer: 'Developer',
  media: 'Media',
  pdf: 'PDF & Docs',
};

type Filter = 'all' | 'favourites' | ToolCategory;

function readStored(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export default function ToolDirectory({ tools }: { tools: ToolDefinition[] }) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<Filter>('all');
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    setFavourites(readStored(FAVOURITES_KEY));
    setRecent(readStored(RECENT_KEY));
  }, []);

  const toggleFavourite = (slug: string) => {
    setFavourites((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev];
      try { localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next)); } catch { /* best-effort */ }
      return next;
    });
  };

  const categories: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'All Utilities', count: tools.length },
    { id: 'favourites', label: 'Favourites', count: favourites.length },
    { id: 'developer', label: 'Developer & Security', count: tools.filter((t) => t.category === 'developer').length },
    { id: 'media', label: 'Media & Images', count: tools.filter((t) => t.category === 'media').length },
    { id: 'pdf', label: 'PDF & Documents', count: tools.filter((t) => t.category === 'pdf').length },
  ];

  const filteredTools = useMemo(() => {
    const query = search.toLowerCase().trim();
    return tools.filter((tool) => {
      const matchesCategory =
        activeCategory === 'all' ||
        (activeCategory === 'favourites' ? favourites.includes(tool.slug) : tool.category === activeCategory);
      const matchesSearch =
        !query ||
        tool.name.toLowerCase().includes(query) ||
        tool.shortDescription.toLowerCase().includes(query) ||
        tool.seo.keywords.some((k) => k.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [tools, search, activeCategory, favourites]);

  const recentTools = recent
    .map((slug) => tools.find((t) => t.slug === slug))
    .filter((t): t is ToolDefinition => Boolean(t));

  return (
    <div className="space-y-6">
      {recentTools.length > 0 && !search && activeCategory === 'all' && (
        <section aria-label="Recently used" className="rounded-2xl border border-slate-800/90 bg-slate-900/50 px-4 py-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            <Clock3 className="w-3.5 h-3.5 text-indigo-400" /> Recently used
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {recentTools.map((tool) => (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                onClick={() => recordRecentTool(tool.slug)}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-slate-300 hover:border-indigo-500/50 hover:text-white transition-colors"
              >
                {tool.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="p-3 sm:p-4 rounded-2xl bg-slate-900/80 border border-slate-800/95 backdrop-blur-md shadow-2xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tools by name or keyword (e.g. 'json', 'pdf', 'qr')…"
            aria-label="Search tools"
            className="w-full pl-10 pr-16 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {search ? (
            <button onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900 text-[10px] font-mono text-slate-500 border border-slate-800">
              ⌘K
            </kbd>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0" role="tablist" aria-label="Tool categories">
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-slate-800/70'
                }`}
              >
                {cat.id === 'favourites' && <Star className="w-3 h-3" />}
                <span>{cat.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredTools.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30">
          <p className="text-base font-medium text-slate-300">
            {activeCategory === 'favourites' && !search
              ? 'No favourites yet — star a tool to pin it here.'
              : `No utilities match “${search}”`}
          </p>
          <button
            onClick={() => { setSearch(''); setActiveCategory('all'); }}
            className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTools.map((tool, index) => {
            const IconComponent = ICON_MAP[tool.iconName] || Braces;
            const isFavourite = favourites.includes(tool.slug);
            return (
              <article
                key={tool.slug}
                style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                className="lf-card-in group relative p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800/90 hover:border-indigo-500/60 transition-all duration-200 shadow-lg hover:shadow-indigo-500/10 hover:-translate-y-0.5"
              >
                <button
                  onClick={() => toggleFavourite(tool.slug)}
                  aria-label={isFavourite ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`}
                  aria-pressed={isFavourite}
                  className={`absolute top-4 right-4 z-10 p-1.5 rounded-lg transition-colors ${isFavourite ? 'text-amber-300' : 'text-slate-600 hover:text-amber-300'}`}
                >
                  <Star className="w-4 h-4" fill={isFavourite ? 'currentColor' : 'none'} />
                </button>
                <Link href={`/tools/${tool.slug}`} onClick={() => recordRecentTool(tool.slug)} className="flex flex-col justify-between h-full">
                  <div className="space-y-4">
                    <div className="flex items-start gap-2 pr-8">
                      <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      {tool.isNew && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">New</span>
                      )}
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-400 border border-slate-700/60">
                        {CATEGORY_LABEL[tool.category]}
                      </span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors flex items-center justify-between gap-2">
                        <span>{tool.name}</span>
                        <ArrowUpRight className="w-4 h-4 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform text-indigo-400" />
                      </h2>
                      <p className="text-xs text-slate-400 leading-relaxed mt-1.5">{tool.shortDescription}</p>
                    </div>
                  </div>
                  <div className="mt-6 pt-3.5 border-t border-slate-800/70 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 flex items-center gap-1">
                      {tool.runsInWorker ? (
                        <><Cpu className="w-3.5 h-3.5 text-indigo-400" /> Web Worker</>
                      ) : (
                        <><Zap className="w-3.5 h-3.5 text-amber-400" /> Zero Cloud Upload</>
                      )}
                    </span>
                    <span className="font-semibold text-indigo-400 group-hover:underline">Open Studio →</span>
                  </div>
                </Link>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
