import { useEffect, useState } from 'react';
import icon from './mygoolapk-icon.png';

const STORAGE_KEY = 'mygoolapk-banner';
const SHOW_EVERY = 7 * 24 * 60 * 60 * 1000;
const RELEASES_URL = 'https://github.com/XiaoMengXinX/MyGoolApk/releases/latest';

// readState returns what this browser remembers of the banner. Storage that
// is unavailable or holds something else reads as never shown.
function readState() {
    try {
        const state = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return state && typeof state === 'object' ? state : {};
    } catch {
        return {};
    }
}

function writeState(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { }
}

// MyGoolApkBanner introduces MyGoolApk once every SHOW_EVERY in a browser,
// and never again after the reader closes it.
export default function MyGoolApkBanner() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const state = readState();
        const now = Date.now();
        if (state.dismissed || (state.shownAt && now - state.shownAt < SHOW_EVERY)) return;
        writeState({ ...state, shownAt: now });
        setVisible(true);
    }, []);

    if (!visible) return null;

    const dismiss = () => {
        writeState({ ...readState(), dismissed: true });
        setVisible(false);
    };

    return (
        <aside className="app-banner" aria-label="MyGoolApk">
            <a className="app-banner-link" href={RELEASES_URL} target="_blank" rel="noopener noreferrer">
                <img className="app-banner-icon" src={icon.src} alt="" width="48" height="48" />
                <span className="app-banner-text">
                    <strong className="app-banner-title">MyGoolApk</strong>
                    <span className="app-banner-subtitle">原生界面的第三方酷安客户端</span>
                </span>
                <span className="app-banner-action">下载</span>
            </a>
            <button className="app-banner-close" type="button" aria-label="关闭" onClick={dismiss}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                </svg>
            </button>
        </aside>
    );
}
