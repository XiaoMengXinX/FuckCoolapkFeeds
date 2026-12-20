import { SITE_ORIGIN, getFeedUrl } from '../lib/siteConfig';
import { fetchFeedList } from '../lib/internalApi';
import { isIndexableFeed } from '../lib/feedSeo';

const DEFAULT_FEED_LIMIT = 20;
const RANKING_PAGES = [1, 2, 3];

const escapeXml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const getFeedLimit = () => {
    const value = Number.parseInt(process.env.SITEMAP_FEED_LIMIT || '', 10);
    return Number.isInteger(value) && value > 0 ? value : DEFAULT_FEED_LIMIT;
};

const toLastModified = (dateline) => {
    const timestamp = Number(dateline);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return null;

    const date = new Date(timestamp * 1000);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const getSitemapFeedEntries = async (req) => {
    const results = await Promise.allSettled([
        ...RANKING_PAGES.map(page => fetchFeedList(req, `headlines?page=${page}`)),
        ...RANKING_PAGES.map(page => fetchFeedList(req, `headlines?source=weekly-article&page=${page}`, { expandCards: true })),
    ]);
    const entries = new Map();
    let incomplete = false;
    for (const result of results) {
        if (result.status === 'rejected') {
            console.error('Failed to load sitemap ranking page:', result.reason);
            incomplete = true;
            continue;
        }
        for (const feed of result.value) {
            const id = String(feed.id || '');
            if (!/^[1-9]\d*$/.test(id) || entries.has(id) || !isIndexableFeed(feed)) continue;
            entries.set(id, { loc: getFeedUrl(id), lastmod: toLastModified(feed.dateline) });
        }
    }
    return { feedEntries: [...entries.values()].slice(0, getFeedLimit()), incomplete };
};

const renderUrl = ({ loc, lastmod }) => [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
    '  </url>',
].filter(Boolean).join('\n');

const renderSitemap = (feedEntries) => {
    const urls = [
        { loc: `${SITE_ORIGIN}/` },
        ...feedEntries,
    ];

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        urls.map(renderUrl).join('\n'),
        '</urlset>',
    ].join('\n');
};

export async function getServerSideProps({ req, res }) {
    const { feedEntries, incomplete } = await getSitemapFeedEntries(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', incomplete || feedEntries.length === 0
        ? 'no-store'
        : 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
    res.write(renderSitemap(feedEntries));
    res.end();

    return { props: {} };
}

export default function Sitemap() {
    return null;
}
