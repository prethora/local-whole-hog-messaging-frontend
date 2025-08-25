import React, { useMemo } from 'react';
import { atomStore, serviceSync } from '../../services/sync.service';
import Icon from './Icon';
import { s } from '../../lib/styler';

export type CustomMultiSelectProps = {
    value: string[];
    onChange: (newValue: string[]) => void;
    options: { [id: string]: string };
    popupTitle: string;
};

export default function CustomMultiSelect({ value, onChange, options, popupTitle }: CustomMultiSelectProps) {
    const handleRemove = (idToRemove: string) => {
        onChange(value.filter(id => id !== idToRemove));
    };

    const handleAdd = () => {
        const availableOptions = Object.fromEntries(
            Object.entries(options).filter(([id]) => !value.includes(id))
        );

        if (Object.keys(availableOptions).length === 0) return;

        atomStore.set(serviceSync.atomSelectListPopupState, {
            title: popupTitle,
            options: availableOptions,
            onSelect: (selectedId) => {
                onChange([...value, selectedId]);
            },
        });
    };

    const hasMoreOptions = useMemo(() => {
        return Object.keys(options).length > value.length;
    }, [options, value]);

    return (
        <div className="w-full border border-gray-300 rounded-md bg-white">
            {value.map(id => (
                <div key={id} className="flex items-center justify-between p-2 border-b border-gray-200 last:border-b-0">
                    <span className="text-sm text-gray-800">{options[id] || id}</span>
                    <Icon className='relative top-[1px]' name="bx-x" size="20px" color="#999" onClick={() => handleRemove(id)} activeExpand={4} />
                </div>
            ))}
            <div
                onClick={hasMoreOptions ? handleAdd : undefined}
                className={s(
                    'flex items-center justify-center p-2 text-gray-400',
                    { 'cursor-pointer hover:bg-gray-50 active:bg-gray-100': hasMoreOptions, 'opacity-50': !hasMoreOptions },
                    []
                )}
            >
                <Icon className='relative top-[2px]' name="bx-plus" size="24px" disabled />
            </div>
        </div>
    );
}