import { showDropdown } from '../utils/dropdown';
import { downloadMp4, downloadGif } from '../utils/download';
import { registerDownload } from '../utils/downloadButton';

export function initGifDownload(settings: Record<string, boolean>): void {
    registerDownload('gif', settings, (videoEl, tweetId, btn, position) => {
        showDropdown(btn, [
            { label: chrome.i18n.getMessage('downloadVideoBtn'), onClick: () => downloadMp4(videoEl, tweetId) },
            { label: chrome.i18n.getMessage('downloadGifBtn'), onClick: () => downloadGif(videoEl, tweetId) },
        ], position === 'bottom' ? 'up' : 'down');
    });
}
