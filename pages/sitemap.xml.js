import { SITE_ORIGIN, getFeedUrl } from '../lib/siteConfig';
import { fetchFeedList } from '../lib/internalApi';

const DEFAULT_FEED_LIMIT = 20;
const INDEXABLE_FEED_TYPES = new Set([
    'feed',
    'comment',
    'picture',
    'question',
    'answer',
    'rating',
    'feedArticle',
    'productAlbum',
]);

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

const hasVisibleText = (value) => {
    if (typeof value !== 'string') return false;

    return value
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .trim()
        .length > 0;
};

const hasMedia = (feed) => (
    Boolean(feed.message_cover || feed.pic) ||
    (Array.isArray(feed.picArr) && feed.picArr.some(Boolean))
);

const isIndexableFeed = (feed) => {
    if (!feed || !INDEXABLE_FEED_TYPES.has(feed.feedType)) return false;

    return (
        hasVisibleText(feed.message_title) ||
        hasVisibleText(feed.title) ||
        hasVisibleText(feed.message) ||
        hasMedia(feed)
    );
};

const getSitemapFeedEntries = async (req) => {
    try {
        const feeds = await fetchFeedList(req, 'headlines?page=1');
        const seen = new Set();

        return feeds
            .filter(isIndexableFeed)
            .map((feed) => {
                const id = String(feed.id || '');
                if (!/^\d+$/.test(id) || seen.has(id)) return null;
                seen.add(id);

                return {
                    loc: getFeedUrl(id),
                    lastmod: toLastModified(feed.dateline),
                };
            })
            .filter(Boolean)
            .slice(0, getFeedLimit());
    } catch (error) {
        console.error('Failed to load feed IDs for sitemap:', error);
        return [];
    }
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
    const feedEntries = await getSitemapFeedEntries(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
    res.write(renderSitemap(feedEntries));
    res.end();

    return { props: {} };
}

export default function Sitemap() {
    return null;
}
