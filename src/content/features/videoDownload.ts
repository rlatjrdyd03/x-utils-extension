import './videoDownload.css';
import { getTweetInfoFromArticle } from '../utils/tweet';
import { showToast } from '../utils/toast';

async function downloadVideo(video: HTMLVideoElement, tweetId: string): Promise<void> {
    video.dataset.xutilsPost = tweetId;
    video.dispatchEvent(new Event('xutils-video-source', { bubbles: true }));
    const url = video.dataset.xutilsSource || video.currentSrc || video.src;
    delete video.dataset.xutilsPost;
    delete video.dataset.xutilsSource;
    try {
        const started = await chrome.runtime.sendMessage({ type: 'DOWNLOAD_VIDEO', url, tweetId });
        showToast(chrome.i18n.getMessage(started ? 'videoStartedToast' : 'videoFailedToast'));
    } catch {
        showToast(chrome.i18n.getMessage('videoFailedToast'));
    }
}

function injectDownloadButton(container: HTMLElement): void {
    const btn = document.createElement('button');
    btn.dataset.videoDownload = 'true';
    btn.title = chrome.i18n.getMessage('downloadVideoBtn');
    btn.setAttribute('aria-label', btn.title);
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
            <path d="M11.99 16l-5.7-5.7L7.7 8.88l3.29 3.3V2.59h2v9.59l3.3-3.3 1.41 1.42-5.71 5.7zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"></path>
        </svg>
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
        void downloadVideo(videoEl, tweetId);
    });

    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(btn);
}

function scanAndInject(): void {
    const active = new Set<HTMLElement>();
    for (const video of document.querySelectorAll('video')) {
        if (!video.closest('article, [role="dialog"]') && !location.pathname.includes('/status/')) continue;
        const container = video.closest<HTMLElement>('[data-testid="tweetPhoto"]')
            ?? video.closest<HTMLElement>('[data-testid="videoPlayer"], [data-testid="videoComponent"]')
            ?? video.parentElement;
        if (!container || container.querySelector('[data-gif-download]')) continue;

        const isGif = /\/tweet_video(?:_thumb)?\//.test(video.poster + ' ' + video.src)
            || Array.from(container.querySelectorAll('span')).some(span => span.textContent?.trim() === 'GIF');
        if (isGif) continue;

        active.add(container);
        if (!container.querySelector(':scope > [data-video-download]')) injectDownloadButton(container);
    }
    for (const button of document.querySelectorAll('[data-video-download]')) {
        if (!button.parentElement || !active.has(button.parentElement)) button.remove();
    }
}

export function initVideoDownload(cachedSettings: Record<string, boolean>): void {
    let pending = false;
    const observer = new MutationObserver(() => {
        if (pending || !cachedSettings['videodownload']) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            if (cachedSettings['videodownload']) scanAndInject();
        });
    });
    observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ['poster', 'src'] });

    chrome.storage.onChanged.addListener((changes) => {
        if (!('videodownload' in changes)) return;
        if (changes.videodownload.newValue) {
            scanAndInject();
        } else {
            document.querySelectorAll('[data-video-download]').forEach(btn => btn.remove());
        }
    });
    if (cachedSettings['videodownload']) scanAndInject();
}
