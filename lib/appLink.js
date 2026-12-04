// Opening a post: Coolapk's app on phones and the web page on desktops, or
// MyGoolApk on any platform when the reader picks it. Coolapk's app claims
// every www.coolapk.com path, as a verified Android App Link and an iOS
// Universal Link.

const COOLAPK_PACKAGE = 'com.coolapk.market';
const APP_KEY = 'open-in-app';

export const coolapkPostUrl = (id, feedType) =>
    `https://www.coolapk.com/${feedType === 'picture' ? 'picture' : 'feed'}/${id}`;

// detectPlatform tells Android, iOS (iPadOS reports a Mac with touch) and
// the rest apart, in the browser.
export function detectPlatform() {
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    return 'desktop';
}

// readOpenApp returns the app this browser opens posts in: 'coolapk',
// unless the reader picked 'mygoolapk'.
export function readOpenApp() {
    try {
        return localStorage.getItem(APP_KEY) === 'mygoolapk' ? 'mygoolapk' : 'coolapk';
    } catch {
        return 'coolapk';
    }
}

export function saveOpenApp(app) {
    try {
        localStorage.setItem(APP_KEY, app);
    } catch { }
}

export function openMyGoolApk(platform, id) {
    window.location.href = platform === 'android'
        ? `intent://feed/${id}#Intent;scheme=mygoolapk;end`
        : `mygoolapk://feed/${id}`;
}

// openCoolapk opens the post in Coolapk's app. Android names its package,
// as Chrome keeps a claimed link that a page navigates to in the tab, and
// shows the web page when Coolapk is not installed.
export function openCoolapk(platform, coolapkUrl) {
    window.location.href = platform === 'android'
        ? `intent://${coolapkUrl.replace(/^https:\/\//, '')}#Intent;scheme=https;package=${COOLAPK_PACKAGE};S.browser_fallback_url=${encodeURIComponent(coolapkUrl)};end`
        : coolapkUrl;
}
