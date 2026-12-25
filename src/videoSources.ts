// Runs in the page before X loads. MediaSource blob URLs cannot be saved as MP4.
(() => {
    interface VideoVariant {
        content_type: string;
        url: string;
        bitrate?: number;
    }

    interface PostNode {
        id_str?: string;
        extended_entities?: { media?: PostNode[] };
        type?: string;
        media_url_https?: string;
        video_info?: { variants?: VideoVariant[] };
    }

    const sources = new Map<string, string>();

    function mediaKey(url?: string): string {
        return url?.match(/\/(?:ext_tw_video_thumb|amplify_video_thumb|tweet_video_thumb|ext_tw_video|amplify_video)\/([\w-]+)/)?.[1]
            ?? url?.split('?')[0] ?? '';
    }

    function collect(node: unknown): void {
        if (!node || typeof node !== 'object') return;
        const value = node as PostNode;
        const media = value.extended_entities?.media;
        if (value.id_str && Array.isArray(media)) {
            const videos = media.filter(item => item.type === 'video');
            if (videos.length === 1) remember('post:' + value.id_str, videos[0]);
        }
        const variants = value.video_info?.variants;
        if (value.type === 'video' && Array.isArray(variants)) {
            remember(mediaKey(value.media_url_https), value);
            return;
        }
        for (const child of Object.values(value)) collect(child);
    }

    function remember(key: string, media: PostNode): void {
        const variants = media.video_info?.variants;
        if (!key || !Array.isArray(variants)) return;
        const best = variants.filter(v => v.content_type === 'video/mp4' && v.url)
            .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];
        if (!best) return;
        sources.set(key, best.url);
        if (sources.size > 1000) {
            const oldest = sources.keys().next().value;
            if (oldest !== undefined) sources.delete(oldest);
        }
    }

    function isPostResponse(url: string): boolean {
        return /^https:\/\/(?:api\.)?(?:x|twitter)\.com\/(?:i\/api\/)?graphql\//.test(url);
    }

    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (...args) {
        this.addEventListener('load', () => {
            if (!isPostResponse(this.responseURL)) return;
            try {
                collect(this.responseType === 'json' ? this.response : JSON.parse(this.responseText));
            } catch {
                // Ignore non-JSON responses.
            }
        }, { once: true });
        return send.apply(this, args);
    };

    const originalFetch = window.fetch;
    window.fetch = async function (this: Window, ...args: Parameters<typeof fetch>) {
        const response = await originalFetch.apply(this, args);
        if (isPostResponse(response.url)) {
            response.clone().json().then(collect).catch(() => {});
        }
        return response;
    };

    document.addEventListener('xutils-video-source', event => {
        const video = event.target;
        if (!(video instanceof HTMLVideoElement)) return;
        const url = video.poster
            ? sources.get(mediaKey(video.poster))
            : sources.get('post:' + video.dataset.xutilsPost);
        if (url) video.dataset.xutilsSource = url;
    });
})();
