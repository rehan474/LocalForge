'use client';

import { useEffect } from 'react';

export const RECENT_KEY = 'localforge:recent';
export const FAVOURITES_KEY = 'localforge:favourites';

export function recordRecentTool(slug: string) {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const existing: string[] = raw ? JSON.parse(raw) : [];
    const next = [slug, ...existing.filter((s) => s !== slug)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode): recents are best-effort.
  }
}

export default function RecordRecent({ slug }: { slug: string }) {
  useEffect(() => {
    recordRecentTool(slug);
  }, [slug]);
  return null;
}
