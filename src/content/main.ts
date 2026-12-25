import './features/mediaDownload.css';
import { initViewQuotes } from "./features/viewQuotes";
import { initFixTweet } from "./features/fixTweet";
import { initMediaDownload } from './features/mediaDownload';

const cachedSettings: Record<string, boolean> = {
    viewquotes: true,
    fixtweet: true,
    gifdownload: false,
    videodownload: true,
};

chrome.storage.sync.get(cachedSettings, (settings) => {
    Object.assign(cachedSettings, settings);
    initMediaDownload(cachedSettings);
});

chrome.storage.onChanged.addListener((changes) => {
    for (const key in changes) {
        cachedSettings[key] = changes[key].newValue as boolean;
    }
});

initViewQuotes(cachedSettings);
initFixTweet(cachedSettings);
