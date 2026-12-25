import { initViewQuotes } from "./features/viewQuotes";
import { initFixTweet } from "./features/fixTweet";
import { initGifDownload } from './features/gifDownload';
import { initVideoDownload } from './features/videoDownload';

const cachedSettings: Record<string, boolean> = {
    viewquotes: true,
    fixtweet: true,
    gifdownload: false,
    videodownload: true,
};

chrome.storage.sync.get(cachedSettings, (settings) => {
    Object.assign(cachedSettings, settings);
    initGifDownload(cachedSettings);
    initVideoDownload(cachedSettings);
});

chrome.storage.onChanged.addListener((changes) => {
    for (const key in changes) {
        cachedSettings[key] = changes[key].newValue as boolean;
    }
});

initViewQuotes(cachedSettings);
initFixTweet(cachedSettings);
