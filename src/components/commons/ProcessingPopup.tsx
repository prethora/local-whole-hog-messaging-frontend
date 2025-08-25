import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
import React, { useEffect, useRef, useState } from "react";
import { s } from "../../lib/styler";
import Loader from "./Loader";
import Icon from "./Icon";
import EventPane from "./EventPane";
import PopupFadeIn from "./PopupFadeIn";

export default function ProcessingPopup() {
    const [popupState, setPopupState] = useAtom(serviceSync.atomProcessingPopupState);
    const [status, setStatus] = useState<'loading' | 'error'>('loading');
    const [errorMessage, setErrorMessage] = useState('');
    const lastPopupStateRef = useRef<any>(null);

    const startProcess = async () => {
        if (!popupState) return;

        setStatus('loading');
        setErrorMessage('');

        try {
            const result = await popupState.promiseFactory();
            popupState.onComplete?.(result);
            setPopupState(null);
        } catch (err: any) {
            const message =
                err?.message && typeof err.message === 'string' && err.message.trim() !== ''
                    ? err.message
                    : popupState.defaultErrorMessage || 'A network connection error occurred. Retry?';
            setErrorMessage(message);
            setStatus('error');
        }
    };

    useEffect(() => {
        if (popupState && lastPopupStateRef.current === null) {
            startProcess();
        }
        lastPopupStateRef.current = popupState;
    }, [popupState]);

    const handleClose = () => {
        popupState?.onCancel?.();
        setPopupState(null);
    };

    const open = !!popupState;

    return (
        <PopupFadeIn open={open}>
            <div className="absolute-frame z-10 bg-black/75 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 text-center">
                    {status === 'loading' && (
                        <>
                            <Loader color="white" size={20} />
                            <span className="text-white">{popupState?.caption}</span>
                        </>
                    )}
                    {status === 'error' && (
                        <>
                            <div className="relative">
                                <Icon name="bx-refresh" size="48px" color="white" />
                                <EventPane overlapAll={10} onClick={startProcess} />
                            </div>
                            <p className="text-red-400 max-w-xs font-bold">{errorMessage}</p>
                        </>
                    )}
                </div>

                {status === 'error' && (
                    <div className="absolute top-4 right-4">
                        <div className="relative">
                            <Icon name="bx-x" size="38px" color="white" />
                            <EventPane overlapAll={5} onClick={handleClose} />
                        </div>
                    </div>
                )}
            </div>
        </PopupFadeIn>
    );
}