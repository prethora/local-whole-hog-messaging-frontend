import { useAtom } from 'jotai';
import React, { useCallback } from 'react';
import { serviceSync } from '../../services/sync.service';
import PopupFadeIn from './PopupFadeIn';
import Icon from './Icon';
import EventPane from './EventPane';
import { s } from '../../lib/styler';

export default function ImageSourceSelectionPopup() {
    const [popupState, setPopupState] = useAtom(serviceSync.atomImageSourceSelectionPopupState);

    const handleClose = useCallback(() => {
        popupState?.onCancel();
        setPopupState(null);
    }, [popupState, setPopupState]);

    const handleCameraClick = useCallback(() => {
        popupState?.onCamera();
        setPopupState(null);
    }, [popupState, setPopupState]);

    const handleGalleryClick = useCallback(() => {
        popupState?.onGallery();
        setPopupState(null);
    }, [popupState, setPopupState]);

    return (
        <PopupFadeIn open={!!popupState}>
            <div className="absolute-frame bg-black/60 flex items-center justify-center p-4">
                <div className="absolute top-4 right-4">
                    <Icon name="bx-x" size="38px" color="white" disabled />
                </div>
                <EventPane overlapAll={0} onClick={handleClose} />
                <div className={s("relative bg-white shadow-xl w-full max-w-sm", {}, [
                    ["rounded-b-lg", "rounded-lg", !!popupState?.recommendLandscape]
                ])}>
                    <div className="absolute top-0 left-0 right-0 h-0">
                        {popupState?.recommendLandscape && (
                            <div className="absolute bottom-[0px] left-0 right-0 bg-gray-400 rounded-t-lg p-4 pr-[20px] text-white font-bold flex items-center justify-center gap-[6px] text-[11px] esm:text-[12px] sm:text-[14px]">
                                <Icon className='relative top-[1px] sm:top-[3px]' name="bx-info-circle" /> For best results, use landscape photos
                            </div>
                        )}
                    </div>
                    <div className="relative text-center p-6 active:bg-gray-100">
                        <Icon name="bxs-camera" size="36px" color="#caa24e" />
                        <h3 className="mt-[6px] text-lg font-bold text-gray-800">Take Photo</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Use your device's camera
                        </p>
                        <EventPane overlapAll={0} onClick={handleCameraClick} />
                    </div>

                    <div className="border-t border-gray-200"></div>

                    <div className="relative text-center p-6 active:bg-gray-100">
                        <Icon name="bx-images" size="36px" color="#caa24e" />
                        <h3 className="mt-2 text-lg font-bold text-gray-800">
                            {popupState?.multi ? "Choose Photos" : "Choose Photo"}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {popupState?.multi ? "Select photos from your library" : "Select a photo from your library"}
                        </p>
                        <EventPane overlapAll={0} onClick={handleGalleryClick} />
                    </div>
                </div>
            </div>
        </PopupFadeIn>
    );
}