import { Capacitor } from "@capacitor/core";
import { serviceSync } from "../services/sync.service";
import { takePictureAsBlob } from "./camera";
import { libMisc } from "./misc";

function selectFromGallery(multi: boolean): Promise<Blob[] | null> {
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.multiple = multi;
        input.style.display = 'none';

        const cleanup = () => {
            if (document.body.contains(input)) {
                document.body.removeChild(input);
            }
            window.removeEventListener('focus', onFocus);
        };

        const onFocus = () => {
            // Timeout needed because the change event fires after focus.
            setTimeout(() => {
                // If the input is still in the DOM and has no files, it means the user cancelled.
                if (document.body.contains(input) && (!input.files || input.files.length === 0)) {
                    resolve(null);
                    cleanup();
                }
            }, 500);
        };

        input.onchange = async (event) => {
            const target = event.target as HTMLInputElement;
            if (!target.files || target.files.length === 0) {
                resolve(null);
            } else {
                const blobs = await Promise.all(
                    Array.from(target.files).map(file => libMisc.fileToBlob(file))
                );
                resolve(blobs);
            }
            cleanup();
        };

        window.addEventListener('focus', onFocus);
        document.body.appendChild(input);
        input.click();
    });
}

export async function getImageBlobs(options?: { multi?: boolean; recommendLandscape?: boolean }): Promise<Blob[] | null> {
    const multi = options?.multi ?? false;
    const recommendLandscape = options?.recommendLandscape ?? false;

    if (!Capacitor.isNativePlatform()) {
        return selectFromGallery(multi);
    } else {
        return new Promise((resolve) => {
            const onCamera = async () => {
                const blob = await takePictureAsBlob();
                resolve(blob ? [blob] : null);
            };

            const onGallery = async () => {
                const blobs = await selectFromGallery(multi);
                resolve(blobs);
            };

            const onCancel = () => {
                resolve(null);
            };

            serviceSync.showImageSourceSelectionPopup(onCamera, onGallery, multi, onCancel, recommendLandscape);
        });
    }
}