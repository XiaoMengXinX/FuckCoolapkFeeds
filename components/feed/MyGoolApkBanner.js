import { useEffect, useState } from 'react';
import icon from './mygoolapk-icon.png';

const STORAGE_KEY = 'mygoolapk-banner';
const HIDE_FOR = 7 * 24 * 60 * 60 * 1000;
const RELEASES_URL = 'https://github.com/XiaoMengXinX/MyGoolApk/releases/latest';

// closedAt returns when this browser last closed the banner, 0 when never or
// when storage is unavailable.
function closedAt() {
    try {
        return Number(localStorage.getItem(STORAGE_KEY)) || 0;
    } catch {
        return 0;
    }
}

// MyGoolApkBanner introduces MyGoolApk, and stays hidden for HIDE_FOR after
// the reader closes it.
export default function MyGoolApkBanner() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(Date.now() - closedAt() >= HIDE_FOR);
    }, []);

    if (!visible) return null;

    const close = () => {
        try {
            localStorage.setItem(STORAGE_KEY, String(Date.now()));
        } catch { }
        setVisible(false);
    };

    return (
        <aside className="app-banner" aria-label="MyGoolApk">
            <a className="app-banner-link" href={RELEASES_URL} target="_blank" rel="noopener noreferrer">
                <img className="app-banner-icon" src={icon.src} alt="" width="40" height="40" />
                <span className="app-banner-text">
                    <strong className="app-banner-title">MyGoolApk</strong>
                    <span className="app-banner-subtitle">原生跨平台开源第三方酷安客户端</span>
                </span>
                <span className="app-banner-action">下载</span>
            </a>
            <button className="app-banner-close" type="button" aria-label="关闭" onClick={close}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                </svg>
            </button>
        </aside>
    );
}
