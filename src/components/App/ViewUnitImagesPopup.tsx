import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
import PanelSlideUp from "../commons/PanelSlideUp";
import Icon from "../commons/Icon";
import EventPane from "../commons/EventPane";
import React, { useCallback } from "react";
import AsyncImage from "../commons/AsyncImage";

export default function ViewUnitImagesPopup() {
    const [unitId, setUnitId] = useAtom(serviceSync.atomViewUnitImagesPopupId);
    const [trailers] = useAtom(serviceSync.atomTrailers);

    const trailer = trailers.find(t => t.id === unitId);

    const handleCloseClick = useCallback(() => {
        setUnitId("");
    }, [setUnitId]);

    return (
        <PanelSlideUp open={!!trailer} isPopup>
            <div className="absolute-frame bg-black flex flex-col">
                <div className="basis-[70px] bg-black border-b border-gray-700 flex justify-center items-center font-bold text-white relative text-[19px]">
                    <span className="relative top-[1px]">Unit Images</span>
                    <div className="absolute-frame flex items-center justify-end pr-[6vw]">
                        <div className="relative">
                            <Icon className="relative top-[2px]" name="bx-x" size="32px" color="white" />
                            <EventPane overlapX={7} overlapY={7} onClick={handleCloseClick} />
                        </div>
                    </div>
                </div>
                <div className="flex-grow relative bg-black">
                    <div className="absolute-frame overflow-y-auto p-[15px]">
                        {trailer && (
                            <>
                                <div className="text-white text-center font-bold pb-[15px]">{trailer.title}</div>
                                <div className="flex flex-col gap-[15px]">
                                    {trailer.photos.map((photo) => {
                                        const isFeatured = trailer.featured_product_image === photo.id;
                                        return (
                                            <div key={photo.id} className="relative">
                                                <AsyncImage
                                                    relativeUrl={photo.url}
                                                    alt={`Unit photo ${photo.id}`}
                                                    className="w-full h-auto rounded-md"
                                                    placeholderClassName="w-full aspect-video bg-gray-800 animate-pulse rounded-md"
                                                />
                                                {isFeatured && (
                                                    <div className="absolute inset-0 border-[4px] border-[#caa24e] pointer-events-none rounded-md"></div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </PanelSlideUp>
    );
}