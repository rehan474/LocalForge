import type { MetadataRoute } from 'next';
import { getAllTools } from '@/registry/tool-registry';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://local-forge-lake.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    ...getAllTools().map((tool) => ({
      url: `${SITE_URL}/tools/${tool.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
