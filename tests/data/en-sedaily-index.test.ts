import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EN_INDEX, articlesFor, inSitemapIndex } from '@/lib/archive/en-articles';
import { matchTopics } from '@/lib/archive/en-topics';
import { parseIndex, parseUrlset } from '@/tools/collect-en-sitemap';
const idx = JSON.parse(readFileSync(resolve(__dirname, '../../data/sources/en-sedaily-index.json'), 'utf8'));
const group = JSON.parse(readFileSync(resolve(__dirname, '../../data/groups/daewoo.json'), 'utf8'));
// v4 2항: 사이트맵에서 확인한 실제 기사 주소만. 제목은 사이트맵에 있을 때만, 본문은 없다.
describe('en.sedaily.com sitemap index', () => {
  it('keeps article addresses only, with no article text', () => {
    expect(EN_INDEX.items.length).toBeGreaterThan(100);
    for (const a of EN_INDEX.items) {
      expect(a.url).toMatch(/^https:\/\/en\.sedaily\.com\/[a-z-]+\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+$/);
      expect(a.topics.length).toBeGreaterThan(0);
      expect(a.title === null || a.title.length <= 200).toBe(true);
      expect(Object.keys(a).sort()).toEqual(['dateBasis', 'publishedAt', 'title', 'topics', 'url', 'urlDate']);
    }
  });
  it('every en.sedaily.com address the archive cites is in the sitemaps', () => {
    const cited = group.sources.filter((s: { url: string }) => /en\.sedaily\.com/.test(s.url));
    expect(idx.archiveUrls.length).toBe(cited.length);
    expect(idx.archiveUrls.filter((x: { inSitemap: boolean }) => !x.inSitemap)).toEqual([]);
  });
  it('follow-up articles reach POSCO International and Hanwha Ocean', () => {
    expect(articlesFor('daewoo-international').length).toBeGreaterThan(0);
    expect(articlesFor('daewoo-shipbuilding').length).toBeGreaterThan(0);
    for (const a of articlesFor('daewoo-international')) expect(inSitemapIndex(a.url)).toBe(true);
  });
  it('name rules skip look-alikes', () => {
    expect(matchTopics('https://en.sedaily.com/society/2026/01/01/miryang-apple-cracking-recognized')).not.toContain('apple');
    expect(matchTopics('kospi-at-lehman-level-lows')).not.toContain('lehman');
    // 2026-11-30: 'blockbuster' musicals/drugs are not Blockbuster Inc.; Ssangyong E&C is not Ssangyong Motor
    expect(matchTopics('blockbuster-musicals-crowd-korean-stages-this-winter')).not.toContain('blockbuster');
    expect(matchTopics('ssangyong-ec-wins-238-billion-won-busan-rebuilding')).not.toContain('kg-mobility');
    expect(matchTopics('woori-financial-capital-aims-to-become-ai-leading')).toContain('woori-financial-capital');
    // 2026-11-30 (#100): Green Apple Awards, apple festivals and cider are not Apple Inc.; a pork breed and
    // 'Korean Berkshire' plans are not Berkshire Hathaway; Korea Aerospace University/Administration are not KAI;
    // Jungheung (Daewoo E&C's owner) is not the name of Daewoo E&C.
    for (const s of ['Seongnam Wins Top Honor at Green Apple Awards in London', "AI Can't Taste the Apple, Says 'Macross' Creator", 'Doctors Warn Against Taking Apple Cider Vinegar', 'cheongsong-apple-festival-opens-nov-4-for-20th-edition', 'compound-in-apple-peel-restores-memory-in-mice-korean', 'apple-and-pear-prices-fall-in-korea'])
      expect(matchTopics(s)).not.toContain('apple');
    for (const s of ['No Brand Burger Launches Berkshire K Black Pork Menu Items', "Mirae Asset Life Pursues 'Korean Berkshire' Model", "Chinese Parents Pay Millions to Raise 'Little Warren Buffetts'"])
      expect(matchTopics(s)).not.toContain('berkshire');
    expect(matchTopics('hyundai-rotem-partners-with-korea-aerospace-university-on')).not.toContain('kai');
    expect(matchTopics('korea-aerospace-administration-opens-bidding-for-second')).not.toContain('kai');
    expect(matchTopics('Jungheung, SK Ecoplant Open Unit Sales for 1,575-Home Gwangju Complex')).not.toContain('daewoo-enc');
    // the real companies still match
    expect(matchTopics('Apple Faces Record $43 Million Fine in Korea Over AI Ad Claims')).toContain('apple');
    expect(matchTopics('Buffett Steps Down as Berkshire Chairman After 56 Years')).toContain('berkshire');
    expect(matchTopics('korea-aerospace-posts-earnings-shock-brokerages-cut-targets')).toContain('kai');
    expect(matchTopics('Daewoo E&C Wins Yeouido Hwarang Apartment Rebuilding Project')).toContain('daewoo-enc');
    expect(matchTopics('posco-international-completes-us-shale-gas-field')).toContain('posco-international');
  });
  it('parses the sitemap formats', () => {
    expect(parseIndex('<sitemapindex><sitemap><loc>https://en.sedaily.com/sitemaps/2026-01.xml</loc></sitemap></sitemapindex>')).toEqual(['https://en.sedaily.com/sitemaps/2026-01.xml']);
    const n = parseUrlset('<urlset><url><loc>https://en.sedaily.com/a/2026/11/30/x</loc><news:news><news:publication_date>2026-11-29T23:42:50Z</news:publication_date><news:title>A &amp; B</news:title></news:news></url></urlset>');
    expect(n).toEqual([{ url: 'https://en.sedaily.com/a/2026/11/30/x', title: 'A & B', publishedAt: '2026-11-29T23:42:50Z', lastmod: null }]);
  });
});
