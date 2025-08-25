import React, { useCallback, useRef } from 'react';
import { s } from '../../lib/styler';

export type PopupFadeInProps = {
    open: boolean;
    children: React.ReactNode;
    onFadedOut?: () => void;
};

export default function PopupFadeIn({ open, children, onFadedOut }: PopupFadeInProps) {
    const elemRef = useRef<HTMLDivElement>(null);

    const handleTransitionEnd = useCallback((e: React.TransitionEvent<HTMLDivElement>) => {
        if (e.target === elemRef.current && e.propertyName === "opacity" && !open) {
            onFadedOut?.();
        }
    }, [open, onFadedOut]);

    return (
        <div
            ref={elemRef}
            className={s(
                'absolute-frame z-30 transition-opacity duration-200',
                {},
                [['opacity-100', 'opacity-0 pointer-events-none', open]]
            )}
            onTransitionEnd={handleTransitionEnd}
        >
            {children}
        </div>
    );
}