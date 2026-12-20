import { SITE_ORIGIN, getFeedUrl } from '../lib/siteConfig';

const escapeXml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const getAllowedFeedIds = () => [...new Set([
    ...(process.env.SITEMAP_FEED_IDS || '').split(','),
])]
    .map((id) => id.trim())
    .filter((id) => /^\d+$/.test(id));

const renderUrl = ({ loc, lastmod }) => [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
    '  </url>',
].filter(Boolean).join('\n');

const renderSitemap = () => {
    const urls = [
        { loc: `${SITE_ORIGIN}/` },
        ...getAllowedFeedIds().map((id) => ({
            loc: getFeedUrl(id),
        })),
    ];

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        urls.map(renderUrl).join('\n'),
        '</urlset>',
    ].join('\n');
};

export async function getServerSideProps({ res }) {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
    res.write(renderSitemap());
    res.end();

    return { props: {} };
}

export default function Sitemap() {
    return null;
}
