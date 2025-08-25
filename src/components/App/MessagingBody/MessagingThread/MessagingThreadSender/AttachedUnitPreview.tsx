import { useAtom } from 'jotai';
import React from 'react';
import { serviceSync } from '../../../../../services/sync.service';
import { s } from '../../../../../lib/styler';
import Icon from '../../../../commons/Icon';
import TextEllipsis from '../../../../commons/TextEllipsis';
import AsyncImage from '../../../../commons/AsyncImage';
import NoImage from '../../../../commons/NoImage';

export type AttachedUnitPreviewProps = {
    trailerId: string;
    onRemove: () => void;
    hasImageAttachments: boolean;
};

export default function AttachedUnitPreview({ trailerId, onRemove, hasImageAttachments }: AttachedUnitPreviewProps) {
    const [trailers] = useAtom(serviceSync.atomTrailers);

    const trailer = trailers.find(t => t.id === trailerId);
    const featuredImageUrl = trailer ? serviceSync.getFeaturedImageUrl(trailer) : '';

    if (!trailer) {
        return null; // Or a loading state
    }

    return (
        <div className={s("h-[80px] flex items-center px-[15px] py-[15px] gap-[15px]", {
            "border-t border-gray-400": hasImageAttachments
        })}>
            <div className="w-[65px] h-full shrink-0 border-[2px] border-white bg-white">
                {featuredImageUrl ? (
                    <AsyncImage relativeUrl={featuredImageUrl} className="w-full h-full object-cover object-center" alt={trailer.title} />
                ) : (
                    <div className="w-full h-full bg-gray-200">
                        <NoImage widthClassname='w-[22px]' />
                    </div>
                )}
            </div>
            <div className="flex-grow flex flex-col justify-center gap-[5px] overflow-hidden">
                <TextEllipsis className="text-[14px] font-bold text-white" height={21}>
                    {trailer.title}
                </TextEllipsis>
                <div className="flex gap-[15px] text-[12px] text-gray-300">
                    <span className="hidden sm:block">Stock #: {trailer.stock_number || '(n/a)'}</span>
                    <span>VIN: {trailer.vin || '(n/a)'}</span>
                </div>
            </div>
            <div className="shrink-0 pl-[10px]">
                <Icon className='cursor-pointer text-[#fff] hover:text-[#ddd]' name="bx-x" size="30px" onClick={onRemove} activeExpand={5} />
            </div>
        </div>
    );
}