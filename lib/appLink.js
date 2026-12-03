// Opening a post in an app: MyGoolApk first, else Coolapk's own app.
// Coolapk's app claims every www.coolapk.com path, as a verified Android
// App Link and an iOS Universal Link.
//
// A tap may launch one app. Chrome spends the tap on the first attempt even
// when no app takes it, and Safari opens a Universal Link in the app only
// from a tap, so the page cannot go on to Coolapk by itself: it says
// MyGoolApk did not open, and a second tap opens Coolapk.

const MISSING_DELAY = 1500;
const COOLAPK_PACKAGE = 'com.coolapk.market';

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

// openMyGoolApk tries MyGoolApk and calls missing when the page is still
// shown MISSING_DELAY later, as when MyGoolApk is not installed.
export function openMyGoolApk(platform, id, missing) {
    let timer;
    const leave = () => {
        if (document.visibilityState === 'hidden') stop();
    };
    const stop = () => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', leave);
        window.removeEventListener('pagehide', stop);
    };
    document.addEventListener('visibilitychange', leave);
    window.addEventListener('pagehide', stop);
    timer = setTimeout(() => {
        stop();
        if (document.visibilityState === 'visible') missing();
    }, MISSING_DELAY);
    window.location.href = platform === 'android'
        ? `intent://feed/${id}#Intent;scheme=mygoolapk;end`
        : `mygoolapk://feed/${id}`;
}

// openCoolapk opens the post in Coolapk's app. Android names its package,
// as Chrome keeps a claimed link that a page navigates to in the tab, and
// shows the web page when Coolapk is not installed either.
export function openCoolapk(platform, coolapkUrl) {
    window.location.href = platform === 'android'
        ? `intent://${coolapkUrl.replace(/^https:\/\//, '')}#Intent;scheme=https;package=${COOLAPK_PACKAGE};S.browser_fallback_url=${encodeURIComponent(coolapkUrl)};end`
        : coolapkUrl;
}
