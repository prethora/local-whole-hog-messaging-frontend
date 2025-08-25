import { useAtom } from 'jotai';
import React, { useCallback, useRef } from 'react';
import { serviceSync } from '../../services/sync.service';
import PopupFadeIn from './PopupFadeIn';
import Icon from './Icon';
import EventPane from './EventPane';

export default function AddUnitMethodPopup() {
    const [popupState, setPopupState] = useAtom(serviceSync.atomAddUnitMethodPopupState);
    const cbRef = useRef<() => void>(null);

    const handleClose = useCallback(() => {
        setPopupState(null);
    }, [setPopupState]);

    const handleAiClick = useCallback(() => {
        cbRef.current = popupState?.onAiDecode || null;
        handleClose();
    }, [popupState, handleClose]);

    const handleManualClick = useCallback(() => {
        cbRef.current = popupState?.onManual || null;
        handleClose();
    }, [popupState, handleClose]);

    const handlePopupFadedOut = useCallback(() => {
        cbRef.current?.();
        cbRef.current = null;
    }, []);

    return (
        <PopupFadeIn open={!!popupState} onFadedOut={handlePopupFadedOut}>
            <div className="absolute-frame bg-black/60 flex items-center justify-center p-4">
                <div className="absolute top-4 right-4">
                    <Icon name="bx-x" size="38px" color="white" disabled />
                </div>
                <EventPane overlapAll={0} onClick={handleClose} />
                <div className="relative bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
                    <div className="relative text-center p-6 active:bg-gray-100">
                        <Icon className='transform rotate-[90deg]' name="bx-bar-chart-square" size="36px" color="#caa24e" />
                        <h3 className="mt-[6px] text-lg font-bold text-gray-800">AI Decoder</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Upload a photo for instant image to text recognition
                        </p>
                        <EventPane overlapAll={0} onClick={handleAiClick} />
                    </div>

                    <div className="border-t border-gray-200"></div>

                    <div className="relative text-center p-6 active:bg-gray-100">
                        <Icon name="bxs-edit-alt" size="36px" color="#caa24e" />
                        <h3 className="mt-2 text-lg font-bold text-gray-800">Manual</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Input information manually
                        </p>
                        <EventPane overlapAll={0} onClick={handleManualClick} />
                    </div>
                </div>
            </div>
        </PopupFadeIn>
    );
}