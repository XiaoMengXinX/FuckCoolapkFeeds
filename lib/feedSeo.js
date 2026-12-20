import { getFeedPlainText, htmlToText } from './feedText';

const GENERIC_TITLE_PATTERN = /的(?:动态|酷图|评论|提问|回答|评分)$/;

const cleanText = (value) => typeof value === 'string'
    ? htmlToText(value.replace(/<!--break-->|<br\s*\/?>|\\n/gi, '\n')).trim()
    : '';

const getBaseTitle = (feed) => cleanText(feed.message_title) || cleanText(feed.title);

const truncate = (text, limit) => {
    const value = text.replace(/\s+/g, ' ');
    if (value.length <= limit) return value;
    const chars = Array.from(value);
    return chars.length > limit ? `${chars.slice(0, limit - 1).join('').trimEnd()}…` : value;
};

export const isIndexableFeed = (feed) => (
    feed?.feedType === 'feedArticle' && Boolean(getBaseTitle(feed) || cleanText(getFeedPlainText(feed)))
);

export function getFeedSeo(feed, id) {
    const baseTitle = getBaseTitle(feed);
    const content = cleanText(getFeedPlainText(feed));
    const useIntro = !baseTitle || (feed.feedType !== 'feedArticle' && GENERIC_TITLE_PATTERN.test(baseTitle));
    const intro = useIntro && content.split(/[。！？!?；;\r\n]/, 1)[0];
    const username = cleanText(feed.username);
    const fallback = username ? `${username}发布的酷安内容。` : 'Coolapk1s上的酷安内容预览。';
    return {
        title: truncate(intro || baseTitle || `酷安内容 ${id}`, 72),
        description: truncate(content || fallback, 160),
    };
}
