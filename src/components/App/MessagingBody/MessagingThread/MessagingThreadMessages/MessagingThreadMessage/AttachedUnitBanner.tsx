import { useAtom } from 'jotai';
import React from 'react';
import { serviceSync } from '../../../../../../services/sync.service';
import TextEllipsis from '../../../../../commons/TextEllipsis';
import EventPane from '../../../../../commons/EventPane';
import AsyncImage from '../../../../../commons/AsyncImage';
import NoImage from '../../../../../commons/NoImage';

export type AttachedUnitBannerProps = {
    trailerId: string;
    onClick: () => void;
};

export default function AttachedUnitBanner({ trailerId, onClick }: AttachedUnitBannerProps) {
    const [trailers] = useAtom(serviceSync.atomTrailers);

    const trailer = trailers.find(t => t.id === trailerId);
    const featuredImageUrl = trailer ? serviceSync.getFeaturedImageUrl(trailer) : '';

    if (!trailer) {
        return null; // Or a loading state
    }

    return (
        <div className="relative pb-[15px]">
            <div className="flex items-center gap-[15px]">
                <div className="w-[65px] h-[65px] shrink-0 bg-gray-200">
                    {featuredImageUrl && (
                        <AsyncImage
                            relativeUrl={featuredImageUrl}
                            className="w-full h-full object-cover object-center"
                            alt={trailer.title}
                        />
                    )}
                    {!featuredImageUrl && (
                        <NoImage widthClassname='w-[22px]' />
                    )}
                </div>
                <div className="flex-grow flex flex-col justify-center gap-[5px] overflow-hidden">
                    <TextEllipsis className="text-[14px] font-bold text-gray-800" height={21}>
                        {trailer.title}
                    </TextEllipsis>
                    <div className="text-[12px] text-gray-600">
                        <span>Stock #: {trailer.stock_number || '(n/a)'}</span>
                    </div>
                </div>
            </div>
            <EventPane onClick={onClick} overlapAll={0} />
        </div>
    );
}