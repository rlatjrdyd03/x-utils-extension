import { downloadVideo } from '../utils/download';
import { registerDownload } from '../utils/downloadButton';

export function initVideoDownload(settings: Record<string, boolean>): void {
    registerDownload('video', settings, downloadVideo);
}
