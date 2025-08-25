import React, { useEffect, useRef } from 'react';
import { s } from '../../../../../lib/styler';
import Icon from '../../../../commons/Icon';

export type AttachmentMenuProps = {
    open: boolean;
    onClose: () => void;
    onAttachImage: () => void;
    onAttachUnit: () => void;
};

export default function AttachmentMenu({ open, onClose, onAttachImage, onAttachUnit }: AttachmentMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        if (open) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [open, onClose]);

    return (
        <div
            ref={menuRef}
            className={s(
                'absolute bottom-[calc(100%-20px)] left-[20px] z-30 bg-white rounded-lg shadow-lg border border-gray-200 transition-opacity duration-200',
                {},
                [['opacity-100 pointer-events-auto', 'opacity-0 pointer-events-none', open]]
            )}
        >
            <div className="flex flex-col p-[8px]">
                <button
                    onClick={onAttachImage}
                    className="flex items-center gap-[12px] w-full text-left p-[10px] rounded-md hover:bg-gray-100 active:bg-gray-200 cursor-pointer"
                >
                    <Icon className="relative top-[2px]" name="bxs-image" size="22px" color="#666" />
                    <span className="text-gray-700 text-[14px]">Attach Images</span>
                </button>
                <button
                    onClick={onAttachUnit}
                    className="flex items-center gap-[12px] w-full text-left p-[10px] rounded-md hover:bg-gray-100 active:bg-gray-200 cursor-pointer"
                >
                    <Icon className="relative top-[2px]" name="bxs-truck" size="22px" color="#666" />
                    <span className="text-gray-700 text-[14px]">Attach Unit</span>
                </button>
            </div>
        </div>
    );
}