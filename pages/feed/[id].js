import { useEffect, useState, useRef } from 'react';
import { detectMarkdown } from '../../lib/markdownProcessor';
import { proxyImage } from '../../lib/imageProxy';
import { getFeedPlainText } from '../../lib/feedText';

import MetaTags from '../../components/feed/MetaTags';
import FeedContent from '../../components/feed/FeedContent';
import { ImageLightbox } from '../../components/feed/ImageLightbox';
import AISummary from '../../components/feed/AISummary';
import AdBanner from '../../components/feed/AdBanner';
import MyGoolApkBanner from '../../components/feed/MyGoolApkBanner';
import { fetchFeedData } from '../../lib/internalApi';
import { getSummaryInput } from '../../lib/aiSummary';
import { optimizeFeedData } from '../../lib/feedOptimizer';
import { styles } from '../../styles/feedStyles';
import { coolapkPostUrl, detectPlatform, openCoolapk, openMyGoolApk, readOpenApp, saveOpenApp } from '../../lib/appLink';

const FeedPage = ({ feed, error, id, hasAISummary, adClient, adSlot }) => {
    const [isBarVisible, setIsBarVisible] = useState(true);
    const [replyVisible, setReplyVisible] = useState(false);
    const replyRef = useRef(null);
    const iframeRef = useRef(null);
    const [lightboxImages, setLightboxImages] = useState([]);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [showLightbox, setShowLightbox] = useState(false);
    const [isPC, setIsPC] = useState(false);
    const [platform, setPlatform] = useState('desktop');
    const [openApp, setOpenApp] = useState('coolapk');
    const [isAppMenuOpen, setIsAppMenuOpen] = useState(false);
    const [formattedDate, setFormattedDate] = useState('');
    const [isMarkdownEnabled, setIsMarkdownEnabled] = useState(false);
    const [isReplyLoading, setIsReplyLoading] = useState(true);

    useEffect(() => {
        const checkIsPC = () => setIsPC(window.matchMedia("(min-width: 768px)").matches);
        checkIsPC();
        setPlatform(detectPlatform());
        setOpenApp(readOpenApp());
        window.addEventListener('resize', checkIsPC);
        if (feed) {
            setFormattedDate(new Date(feed.dateline * 1000).toLocaleString());
            setIsMarkdownEnabled(detectMarkdown(getFeedPlainText(feed)));
        }
        return () => window.removeEventListener('resize', checkIsPC);
    }, [feed]);

    useEffect(() => {
        if (!replyRef.current) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setReplyVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '100px' }
        );
        observer.observe(replyRef.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const onMessage = (e) => {
            if (e.origin !== window.location.origin) return;
            if (e.data?.type === 'reply-height' && iframeRef.current) {
                iframeRef.current.style.height = e.data.height + 'px';
                setIsReplyLoading(false);
            } else if (e.data?.type === 'image-click' && Array.isArray(e.data.images) && e.data.images.length > 0) {
                handleImageClick(e.data.images, e.data.index);
            }
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, []);

    const handleImageClick = (images, index) => {
        setLightboxImages(images);
        setCurrentImageIndex(index);
        setShowLightbox(true);
    };

    const handleImageChange = (index) => {
        setCurrentImageIndex(index);
    };

    const handleCloseLightbox = () => {
        setShowLightbox(false);
        setLightboxImages([]);
        setCurrentImageIndex(0);
    };

    if (error) return <div style={styles.centered}>Error: {error}</div>;

    const coolapkUrl = coolapkPostUrl(id, feed?.feedType);
    const topic = feed?.ttitle?.replace(/\s+/g, '');
    const chooseApp = (app) => {
        setOpenApp(app);
        saveOpenApp(app);
        setIsAppMenuOpen(false);
    };

    return (
        <div style={styles.container}>
            <MetaTags feed={feed} isTelegram={false} id={id} />
            {feed && <MyGoolApkBanner />}
            {feed && (
                <div style={styles.header}>
                    <nav aria-label="面包屑导航" style={internalNavStyle}>
                        <a href="/">Coolapk1s首页</a>
                        {topic && (
                            <>
                                <span aria-hidden="true">/</span>
                                <a href={`/t/${encodeURIComponent(topic)}`}>#{feed.ttitle}</a>
                            </>
                        )}
                    </nav>
                    <h1 style={styles.title}>{feed.message_title || feed.title}</h1>
                    <div style={styles.userInfo}>
                        <img src={proxyImage(feed.userAvatar)} alt={feed.username} style={styles.avatar} />
                        <div style={styles.userMeta}>
                            <strong style={styles.username}>{feed.username}</strong>
                            <div style={styles.dateline}>{formattedDate}</div>
                        </div>
                        <div style={styles.controlsContainer}>
                            <label className="switch">
                                <input type="checkbox" checked={isMarkdownEnabled} onChange={() => setIsMarkdownEnabled(!isMarkdownEnabled)} />
                                <span className="slider"></span>
                            </label>
                        </div>
                    </div>
                </div>
            )}
            {hasAISummary && <AISummary feedId={id} />}
            <div style={styles.content}>
                <FeedContent
                    feed={feed}
                    isPC={isPC}
                    onImageClick={handleImageClick}
                    isMarkdownEnabled={isMarkdownEnabled}
                />
            </div>
            {feed && (
                <>
                    <div className="section-divider-wrapper">
                        <div className="section-divider-line"></div>
                        <div className="section-divider-badge">
                            <span className="divider-icon">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                                </svg>
                            </span>
                            热门评论
                        </div>
                        <div className="section-divider-line-right"></div>
                    </div>

                    <div ref={replyRef} style={replyContainerStyle}>
                        {replyVisible && (
                            <>
                                {isReplyLoading && (
                                    <div className="comment-loader-container">
                                        <div className="comment-loader"></div>
                                        <span>加载热门评论中...</span>
                                    </div>
                                )}
                                <iframe
                                    ref={iframeRef}
                                    src={`/reply/${id}`}
                                    style={{ ...replyIframeStyle, display: isReplyLoading ? 'none' : 'block' }}
                                    scrolling="no"
                                    frameBorder="0"
                                    title="热门评论"
                                />
                            </>
                        )}
                    </div>

                    <AdBanner adClient={adClient} adSlot={adSlot} />
                </>
            )}
            {isBarVisible && (
                <div style={styles.floatingBarContainer}>
                    <div style={{ ...styles.floatingBar, paddingRight: 0 }}>
                        <a
                            href={coolapkUrl}
                            target={platform === 'desktop' ? '_blank' : undefined}
                            rel="noopener noreferrer"
                            onClick={(e) => {
                                if (openApp === 'mygoolapk') openMyGoolApk(platform, id);
                                else if (platform !== 'desktop') openCoolapk(platform, coolapkUrl);
                                else return;
                                e.preventDefault();
                            }}
                            style={styles.originalLinkButton}
                        >
                            {openApp === 'mygoolapk' ? '在 MyGoolApk 打开' : platform === 'desktop' ? '打开原链接' : '在酷安 APP 打开'}
                        </a>
                        <button
                            type="button"
                            className="open-app-toggle"
                            aria-label="选择打开方式"
                            aria-expanded={isAppMenuOpen}
                            onClick={() => setIsAppMenuOpen(!isAppMenuOpen)}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="m6 9 6 6 6-6" />
                            </svg>
                        </button>
                        {isAppMenuOpen && <div className="open-app-backdrop" onClick={() => setIsAppMenuOpen(false)} />}
                        <div className={isAppMenuOpen ? 'open-app-menu open' : 'open-app-menu'} role="menu">
                            {[['coolapk', platform === 'desktop' ? '酷安网页' : '酷安'], ['mygoolapk', 'MyGoolApk']].map(([app, name]) => (
                                <button key={app} type="button" role="menuitemradio" aria-checked={openApp === app} onClick={() => chooseApp(app)}>
                                    {name}
                                    {openApp === app && (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M5 12.5 10 17.5 19 7" />
                                        </svg>
                                    )}
                                </button>
                            ))}
                        </div>
                        <button type="button" className="open-app-close" aria-label="关闭" onClick={() => setIsBarVisible(false)}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                                <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}
            {showLightbox && (
                <ImageLightbox
                    images={lightboxImages}
                    currentIndex={currentImageIndex}
                    onClose={handleCloseLightbox}
                    onImageChange={handleImageChange}
                />
            )}
        </div>
    );
};

const replyContainerStyle = {
    marginTop: '0px',
    paddingTop: '0',
    minHeight: '80px',
};

const internalNavStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
    fontSize: '13px',
    color: '#888',
    flexWrap: 'wrap',
};

const replyIframeStyle = {
    width: '100%',
    border: 'none',
    display: 'block',
    minHeight: '200px',
    overflow: 'hidden',
};

export async function getServerSideProps(context) {
    const { res, params, req } = context;
    const { id } = params;

    const { feed, error } = await fetchFeedData(id, req);

    if (feed) {
        res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600');
    } else {
        res.statusCode = 404;
        res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=0');
    }

    return {
        props: {
            feed: optimizeFeedData(feed),
            error,
            id,
            hasAISummary: Boolean(feed && getSummaryInput(feed)),
            adClient: process.env.ADSENSE_PUBLISHER_ID ?? null,
            adSlot: process.env.ADSENSE_AD_SLOT ?? null,
        }
    };
}

export default FeedPage;
