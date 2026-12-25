import './downloadButton.css';
import { getTweetInfoFromArticle } from './tweet';
import { showToast } from './toast';

type MediaKind = 'gif' | 'video';
type DownloadHandler = (
    video: HTMLVideoElement,
    tweetId: string,
    button: HTMLButtonElement,
    position: 'top' | 'bottom'
) => void;

const handlers: Partial<Record<MediaKind, DownloadHandler>> = {};

function injectDownloadButton(container: HTMLElement, kind: MediaKind, onDownload: DownloadHandler): void {
    const isGif = kind === 'gif';
    const position = isGif && container.closest('[role="dialog"]') ? 'bottom' : 'top';
    const btn = document.createElement('button');
    btn.dataset.xutilsDownload = kind;
    btn.title = chrome.i18n.getMessage(isGif ? 'downloadGifBtn' : 'downloadVideoBtn');
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
            <path d="M11.99 16l-5.7-5.7L7.7 8.88l3.29 3.3V2.59h2v9.59l3.3-3.3 1.41 1.42-5.71 5.7zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"></path>
        </svg>
    `;
    btn.style.cssText = `
        position: absolute;
        ${position === 'bottom' ? 'bottom' : 'top'}: 8px;
        right: 8px;
        background: rgba(0, 0, 0, 0.6);
        backdrop-filter: blur(4px);
        border: none;
        border-radius: 50%;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        color: white;
        transition: opacity 0.2s;
        z-index: 10;
    `;

    btn.addEventListener('click', (e) => {
        if (!e.isTrusted) return;
        e.stopPropagation();
        e.preventDefault();
        const videoEl = container.querySelector('video');
        if (!videoEl) return;
        const article = container.closest('article');
        const tweetId = (article && getTweetInfoFromArticle(article)?.tweetId)
            || location.pathname.match(/\/status\/(\d+)/)?.[1];
        if (!tweetId) {
            showToast(chrome.i18n.getMessage('NoTweetIdToast'));
            return;
        }
        onDownload(videoEl, tweetId, btn, position);
    });

    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(btn);
}

// Both features share one observer so a recycled player only gets one button.
export function registerDownload(kind: MediaKind, settings: Record<string, boolean>, handler: DownloadHandler): void {
    handlers[kind] = handler;
    if (observer) return;
    observePlayers(settings);
}

let observer: MutationObserver | undefined;

function observePlayers(settings: Record<string, boolean>): void {
    function scan() {
        const active = new Set<HTMLElement>();
        for (const video of document.querySelectorAll('video')) {
            const photo = video.closest<HTMLElement>('[data-testid="tweetPhoto"]');
            const player = video.closest<HTMLElement>('[data-testid="videoPlayer"], [data-testid="videoComponent"]');
            const container = photo ?? player ?? video.parentElement;
            if (!container || (!video.closest('article, [role="dialog"]') && !location.pathname.includes('/status/'))) continue;

            const isGif = /\/tweet_video(?:_thumb)?\//.test(video.poster + ' ' + video.src)
                || Array.from(container.querySelectorAll('span')).some(span => span.textContent?.trim() === 'GIF');
            const kind = isGif ? 'gif' : 'video';
            const handler = handlers[kind];
            if (!handler || !settings[isGif ? 'gifdownload' : 'videodownload']) continue;

            active.add(container);
            const button = container.querySelector<HTMLElement>(':scope > [data-xutils-download]');
            if (button?.dataset.xutilsDownload === kind) continue;
            button?.remove();
            injectDownloadButton(container, kind, handler);
        }
        for (const button of document.querySelectorAll('[data-xutils-download]')) {
            if (!button.parentElement || !active.has(button.parentElement)) button.remove();
        }
    }

    let pending = false;
    observer = new MutationObserver(() => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            scan();
        });
    });
    observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ['poster', 'src'] });
    chrome.storage.onChanged.addListener(changes => {
        if ('gifdownload' in changes || 'videodownload' in changes) scan();
    });
    queueMicrotask(scan);
}
