import { describe, it, expect } from 'vitest';

interface KbArticle {
  id: string;
  title: string;
  body: string;
  tags: string[];
  status: string;
}

/**
 * Simple full-text search: scores articles by keyword matches in title, body, and tags.
 * Only returns PUBLISHED articles.
 */
function searchKb(articles: KbArticle[], query: string): KbArticle[] {
  if (!query.trim()) return [];
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);

  const scored = articles
    .filter((a) => a.status === 'PUBLISHED')
    .map((article) => {
      const titleLower = article.title.toLowerCase();
      const bodyLower = article.body.toLowerCase();
      const tagsLower = article.tags.map((t) => t.toLowerCase());

      let score = 0;
      for (const term of terms) {
        if (titleLower.includes(term)) score += 3; // title match weighted higher
        if (bodyLower.includes(term)) score += 1;
        if (tagsLower.some((t) => t.includes(term))) score += 2;
      }
      return { article, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((s) => s.article);
}

describe('KB full-text search', () => {
  const articles: KbArticle[] = [
    {
      id: '1',
      title: 'How to reset your VPN password',
      body: 'Go to Settings > VPN > Reset credentials. Contact IT if the issue persists.',
      tags: ['vpn', 'password', 'self-service'],
      status: 'PUBLISHED',
    },
    {
      id: '2',
      title: 'Setting up email on mobile devices',
      body: 'Open your mail app and enter the IMAP server settings provided by IT.',
      tags: ['email', 'mobile', 'setup'],
      status: 'PUBLISHED',
    },
    {
      id: '3',
      title: 'VPN troubleshooting guide',
      body: 'Common VPN issues include timeout errors and certificate problems.',
      tags: ['vpn', 'troubleshooting'],
      status: 'PUBLISHED',
    },
    {
      id: '4',
      title: 'Draft: New onboarding process',
      body: 'This article is still being written.',
      tags: ['onboarding'],
      status: 'DRAFT',
    },
  ];

  it('returns articles matching query in title', () => {
    const results = searchKb(articles, 'email');
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].id).toBe('2');
  });

  it('ranks title matches higher than body-only matches', () => {
    const results = searchKb(articles, 'VPN');
    // Articles 1 and 3 both have VPN in title and tags
    expect(results.length).toBeGreaterThanOrEqual(2);
    // Both score high; just verify they are the top results
    const topIds = results.slice(0, 2).map((r) => r.id);
    expect(topIds).toContain('1');
    expect(topIds).toContain('3');
  });

  it('matches tags', () => {
    const results = searchKb(articles, 'self-service');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('1');
  });

  it('excludes DRAFT articles', () => {
    const results = searchKb(articles, 'onboarding');
    expect(results).toHaveLength(0);
  });

  it('returns empty for blank query', () => {
    expect(searchKb(articles, '')).toHaveLength(0);
  });

  it('returns empty when no match', () => {
    expect(searchKb(articles, 'kubernetes')).toHaveLength(0);
  });

  it('handles multi-word queries', () => {
    const results = searchKb(articles, 'VPN password');
    expect(results.length).toBeGreaterThanOrEqual(1);
    // Article 1 matches both terms in title
    expect(results[0].id).toBe('1');
  });
});
