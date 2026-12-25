document.addEventListener("DOMContentLoaded", () => {
    const FEATURES = ['viewquotes', 'fixtweet', 'autoTranslate', 'gifdownload', 'videodownload']; // 기능 추가 시 작성
    const defaults = Object.fromEntries(FEATURES.map(id => [id, id !== 'gifdownload' && id !== 'autoTranslate']));

    // 다국어 적용
    document.querySelectorAll("[data-i18n]").forEach(el => {
        (el as HTMLElement).textContent = chrome.i18n.getMessage((el as HTMLElement).dataset.i18n!);
    });

    // 저장된 설정 불러오기
    chrome.storage.sync.get(defaults, (settings) => {
        FEATURES.forEach(id => {
            const el = document.getElementById(id) as HTMLInputElement | null;
            if (el) el.checked = settings[id] as boolean;
        });
    });

    // 변경 시 저장
    FEATURES.forEach(id => {
        const el = document.getElementById(id) as HTMLInputElement | null;
        el?.addEventListener("change", (e) => {
            chrome.storage.sync.set({ [id]: (e.target as HTMLInputElement).checked });
        });
    });

    // 아코디언
    document.getElementById('gifDownloadHeader')?.addEventListener('click', () => {
        const panel = document.getElementById('gifQualityPanel');
        const arrow = document.querySelector('#gifDownloadHeader .accordion-arrow');
        panel?.classList.toggle('open');
        arrow?.classList.toggle('open');
    });
    
    // 화질 버튼
    const qualityBtns = document.querySelectorAll('#gifQualityPanel .quality-btn');
    chrome.storage.sync.get({ gifQuality: 'medium' }, (settings) => {
        qualityBtns.forEach(btn => {
            if ((btn as HTMLElement).dataset.quality === settings.gifQuality) {
                btn.classList.add('active');
            }
            btn.addEventListener('click', () => {
                qualityBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                chrome.storage.sync.set({ gifQuality: (btn as HTMLElement).dataset.quality });
            });
        });
    });
    
    // 링크 서비스 아코디언
    document.getElementById('fixTweetHeader')?.addEventListener('click', () => {
        const panel = document.getElementById('linkServicePanel');
        const arrow = document.querySelector('#fixTweetHeader .accordion-arrow');
        panel?.classList.toggle('open');
        arrow?.classList.toggle('open');
    });

    // 링크 서비스 버튼
    const autoTranslate = document.getElementById('autoTranslate') as HTMLInputElement;
    const serviceBtns = document.querySelectorAll('#linkServicePanel .quality-btn');
    chrome.storage.sync.get({ linkService: 'FxTwitter' }, (settings) => {
        autoTranslate.disabled = settings.linkService !== 'FxTwitter';
        serviceBtns.forEach(btn => {
            if ((btn as HTMLElement).dataset.service === settings.linkService) {
                btn.classList.add('active');
            }
            btn.addEventListener('click', () => {
                serviceBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const service = (btn as HTMLElement).dataset.service;
                autoTranslate.disabled = service !== 'FxTwitter';
                chrome.storage.sync.set({ linkService: service });
            });
        });
    });

    // 버전 표시
    const version = document.querySelector("#version");
    const currentVersion = chrome.runtime.getManifest().version;
    if (version) version.textContent = `v${currentVersion}`;

    // 업데이트 알림
    chrome.storage.local.get('updateVersion', (settings) => {
        if (settings.updateVersion !== currentVersion) return;

        const notice = document.getElementById('updateNotice')!;
        const link = document.getElementById('releaseNotes') as HTMLAnchorElement;
        const close = document.getElementById('dismissUpdate')!;
        link.href = `https://github.com/graybearr/x-utils-extension/blob/v${currentVersion}/RELEASE_NOTES.md`;
        document.getElementById('updateMessage')!.textContent = chrome.i18n.getMessage('updateMessage', currentVersion);
        notice.hidden = false;

        function dismissUpdate() {
            notice.hidden = true;
            chrome.storage.local.remove('updateVersion');
        }

        close.addEventListener('click', dismissUpdate);
        link.addEventListener('click', dismissUpdate);
    });
});
