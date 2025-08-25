import React from 'react';
import { PhotoRecord } from '../../../services/sync.types';
import { serviceSync } from '../../../services/sync.service';
import AsyncImage from '../../commons/AsyncImage';
import EventPane from '../../commons/EventPane';
import Icon from '../../commons/Icon';
import NoImage from '../../commons/NoImage';

export type PhotoManagerPreviewProps = {
    photos: PhotoRecord[];
    featuredImageId: string;
    onClick: () => void;
};

export default function PhotoManagerPreview({ photos, featuredImageId, onClick }: PhotoManagerPreviewProps) {
    const featuredImageUrl = serviceSync.getFeaturedImageUrl({ photos, featured_product_image: featuredImageId } as any);

    return (
        <div className="relative w-full aspect-video bg-gray-200 rounded-md overflow-hidden">
            {featuredImageUrl ? (
                <AsyncImage
                    relativeUrl={featuredImageUrl}
                    className="w-full h-full object-contain object-center"
                    alt="Featured unit"
                    placeholderClassName="w-full h-full bg-gray-300 animate-pulse"
                />
            ) : (
                <div className="w-full h-full bg-gray-200">
                    <NoImage widthClassname='w-[50px]' />
                </div>
            )}

            <div className="absolute top-3 right-3 w-8 h-8 bg-[#caa24e] rounded-full flex items-center justify-center text-white shadow-md">
                <Icon className='relative top-[2px]' name="bxs-edit" size="18px" />
            </div>

            {photos.length > 1 && (
                <div className="absolute bottom-3 right-3 w-8 h-8 bg-[#caa24e] rounded-full flex items-center justify-center text-white text-sm font-bold shadow-md">
                    {photos.length}
                </div>
            )}

            <EventPane overlapAll={0} onClick={onClick} />
        </div>
    );
}