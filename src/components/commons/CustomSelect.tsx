import React from 'react';
import { atomStore, serviceSync } from '../../services/sync.service';
import Icon from './Icon';

export type CustomSelectProps = {
    value: string;
    onChange: (newValue: string) => void;
    options: { [id: string]: string };
    popupTitle: string;
};

export default function CustomSelect({ value, onChange, options, popupTitle }: CustomSelectProps) {
    const handleClick = () => {
        atomStore.set(serviceSync.atomSelectListPopupState, {
            title: popupTitle,
            options,
            selectedId: value,
            onSelect: (selectedId) => {
                onChange(selectedId);
            },
        });
    };

    const displayValue = options[value] || <span className="text-gray-400">Select...</span>;

    return (
        <div
            onClick={handleClick}
            className="w-full flex items-center justify-between p-2 border border-gray-300 rounded-md bg-white cursor-pointer active:bg-gray-100"
        >
            <span className="text-sm text-gray-800">{displayValue}</span>
            <Icon name="bx-chevron-down" size="20px" color="#666" disabled />
        </div>
    );
}