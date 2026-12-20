import Head from 'next/head';
import { proxyImage } from '../../lib/imageProxy';
import { getFeedUrl } from '../../lib/siteConfig';
import { getFeedSeo, isIndexableFeed } from '../../lib/feedSeo';

const MetaTags = ({ feed, id, isTelegram }) => {
    if (!feed) return <Head><title>出错了 - Coolapk1s</title></Head>;

    const { title, description } = getFeedSeo(feed, id);
    const canonicalUrl = getFeedUrl(id);
    const cover = feed.message_cover || feed.picArr?.[0];
    const indexable = !isTelegram && isIndexableFeed(feed);

    return (
        <Head>
            {!isTelegram && (
                <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
            )}
            <title>{`${title} - Coolapk1s`}</title>
            <meta name="description" content={description} />
            <meta name="robots" content={indexable ? 'index,follow' : 'noindex,follow'} />
            <link rel="canonical" href={canonicalUrl} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:site_name" content="Coolapk1s" />
            <meta property="og:url" content={canonicalUrl} />
            <meta property="og:type" content="article" />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            {cover && (
                <>
                    <meta property="og:image" content={proxyImage(cover)} />
                    <meta property="twitter:image" content={proxyImage(cover)} />
                </>
            )}
            {isTelegram && (
                <>
                    <meta property="al:android:app_name" content="Medium" />
                    <meta property="article:published_time" content={new Date(feed.dateline * 1000).toISOString()} />
                    <meta name="author" content={feed.username} />
                </>
            )}
        </Head>
    );
};

export default MetaTags;
