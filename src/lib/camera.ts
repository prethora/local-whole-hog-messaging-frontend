import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";

export const takePictureAsBlob = async (): Promise<Blob | null> => {
    if (await ensureCameraPermissions()) {
        try {
            const image = await Camera.getPhoto({
                quality: 90,
                allowEditing: false,
                resultType: CameraResultType.Base64,
                source: CameraSource.Camera,
            });

            if (!image.base64String) {
                return null;
            }

            const byteCharacters = atob(image.base64String);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);

            return new Blob([byteArray], { type: `image/${image.format}` });
        } catch (err) {
            // User likely canceled
            return null;
        }
    }
    else {
        return null;
    }
};

const ensureCameraPermissions = async (): Promise<boolean> => {
    const { camera } = await Camera.checkPermissions();

    if (camera === "granted") {
        return true;
    }

    if (camera === "denied") {
        // iOS: the user must go to Settings manually
        // Android: you may still request again
        return false;
    }

    const { camera: newStatus } = await Camera.requestPermissions({ permissions: ["camera", "photos"] });
    return newStatus === "granted";
};