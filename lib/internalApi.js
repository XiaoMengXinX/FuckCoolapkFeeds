import { optimizeFeedListData } from './feedOptimizer';

async function fetchInternalApi(req, path) {
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const token = process.env.INTERNAL_AUTH_TOKEN;

    const response = await fetch(`${protocol}://${host}/api/${path}`, {
        headers: token ? { 'X-Internal-Auth': token } : {},
    });
    if (!response.ok) {
        const error = new Error(`API returned ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return response.json();
}

export function setApiErrorResponse(res, error) {
    res.statusCode = error.status === 504 ? 504 : 503;
    res.setHeader('Cache-Control', 'no-store');
}

export async function fetchFeedData(id, req) {
    try {
        const { data } = await fetchInternalApi(req, `feed?id=${encodeURIComponent(id)}`);
        return data || null;
    } catch (error) {
        if (error.status === 404) return null;
        throw error;
    }
}

export async function fetchFeedPage(id, req, res) {
    let feed;
    try {
        feed = await fetchFeedData(id, req);
    } catch (error) {
        setApiErrorResponse(res, error);
        return { feed: null, error: error.message };
    }

    if (feed) {
        res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600');
    } else {
        res.statusCode = 404;
        res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=0');
    }
    return { feed, error: null };
}

export async function fetchHotReplies(id, req) {
    const { data } = await fetchInternalApi(req, `hot_reply?id=${encodeURIComponent(id)}`);
    return data ?? [];
}

export async function fetchFeedList(req, path, { expandCards = false } = {}) {
    const { data } = await fetchInternalApi(req, path);
    const items = data || [];
    const feeds = expandCards ? items.flatMap(item => (
        item?.entityType === 'card' && Array.isArray(item.entities) ? item.entities : [item]
    )) : items;
    return feeds.filter(item => item?.entityType === 'feed').map(optimizeFeedListData);
}
