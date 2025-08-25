import { Capacitor } from "@capacitor/core";
import { useAtom } from "jotai";
import { atomStore, serviceSync } from "../../services/sync.service";
import PanelSlideUp from "../commons/PanelSlideUp";
import Icon from "../commons/Icon";
import EventPane from "../commons/EventPane";
import { useCallback, useEffect, useRef } from "react";
import UnitListItem from "./UnitsPanel/UnitListItem";
import UnitSearch from "./UnitsPanel/UnitSearch";
import UnitListEmpty from "./UnitsPanel/UnitListEmpty";
import { libMisc } from "../../lib/misc";
import { libSdk } from "../../lib/sdk";
import { TrailerRecord } from "../../services/sync.types";
import { bestMatch } from "../../lib/fuse-js";
import { getImageBlobs } from "../../lib/image-picker";

function htmlParagraphsToText(html: string): string {
    return html
        // Replace </p><p> with double newlines
        .replace(/<\/p>\s*<p>/gi, "\n\n")
        // Remove any remaining <p> or </p> tags
        .replace(/<\/?p[^>]*>/gi, "")
        // Strip any other HTML tags entirely
        .replace(/<[^>]+>/g, "")
        // Trim whitespace at the edges
        .trim();
}

export type UnitsPanelProps = {
}

export default function UnitsPanel({ }: UnitsPanelProps) {
    const [openedPanel, setOpenedPanel] = useAtom(serviceSync.atomOpenedPanel);
    const [trailers] = useAtom(serviceSync.atomTrailers);
    const [selectionMode, setSelectionMode] = useAtom(serviceSync.atomUnitSelectionMode);
    const [searchActive, setSearchActive] = useAtom(serviceSync.atomUnitSearchActive);
    const [searchFilter] = useAtom(serviceSync.atomUnitSearchFilter);
    const [_, setViewUnitPopupId] = useAtom(serviceSync.atomViewUnitPopupId);

    const handleMenuClick = useCallback(() => {
        serviceSync.openSideBar();
    }, []);

    const handleCloseClick = useCallback(() => {
        if (searchActive) {
            setSearchActive(false);
        } else if (selectionMode) {
            serviceSync.closeUnitSelectionPanel();
        } else {
            setOpenedPanel("messages");
        }
    }, [searchActive, setSearchActive, setOpenedPanel, selectionMode]);

    const filteredTrailers = (() => {
        if (searchFilter.trim() === "") {
            return trailers;
        }
        const searchResult = serviceSync.trailerFlexIndex.search(searchFilter, { enrich: true });
        const foundIds = new Set<string>();
        if (searchResult.length > 0) {
            searchResult[0].result.forEach((id: any) => {
                const trailerId = id.split(':')[1];
                if (trailerId) {
                    foundIds.add(trailerId);
                }
            });
        }
        return trailers.filter(trailer => foundIds.has(trailer.id));
    })();

    const handleManual = useCallback(() => {
        atomStore.set(serviceSync.atomCreateEditUnitPopupState, { mode: 'create' });
    }, []);

    const processBlob = async (imageBlob: Blob) => {
        serviceSync.showProcessingPopup({
            caption: "Decoding sticker...",
            promiseFactory: async () => {
                const decodedData = await libSdk.decodeTrailerSticker(imageBlob);
                console.log("decodedData", decodedData);
                if (!decodedData) {
                    throw new Error('Failed to decode sticker. Retry?');
                }
                return decodedData;
            },
            onComplete: (decodedData) => {
                const { trailer_make: decodedTrailerMake, trailer_type: decodedTrailerType, ...restOfDecodedData } = decodedData;
                const prefillData: Partial<Omit<TrailerRecord, 'id' | 'timestamp'>> = { ...restOfDecodedData };

                if (decodedTrailerType) {
                    const trailerTypeOptions = serviceSync.fastData.getTrailerOptions().trailer_type;
                    const captions = Object.values(trailerTypeOptions);
                    const result = bestMatch(captions, decodedTrailerType, 0.75);
                    if (result) {
                        const matchedId = Object.keys(trailerTypeOptions).find(
                            key => trailerTypeOptions[key] === result.item
                        );
                        if (matchedId) {
                            prefillData.trailer_type = [matchedId];
                        }
                    }
                }

                if (decodedTrailerMake) {
                    const trailerMakeOptions = serviceSync.fastData.getTrailerOptions().trailer_make;
                    const captions = Object.values(trailerMakeOptions);
                    const result = bestMatch(captions, decodedTrailerMake, 0.75);
                    if (result) {
                        const matchedId = Object.keys(trailerMakeOptions).find(
                            key => trailerMakeOptions[key] === result.item
                        );
                        if (matchedId) {
                            prefillData.trailer_make = matchedId;
                        }
                    }
                    if (!prefillData.trailer_make) {
                        prefillData.trailer_make = "other";
                        prefillData.trailer_make_other = decodedTrailerMake;
                    }
                }
                if (prefillData.description) {
                    prefillData.description = htmlParagraphsToText(prefillData.description);
                }

                atomStore.set(serviceSync.atomCreateEditUnitPopupState, {
                    mode: 'create',
                    prefill: prefillData,
                });
            }
        });
    };

    const handleAiDecode = useCallback(async () => {
        const blobs = await getImageBlobs({ multi: false });
        if (blobs && blobs.length > 0) {
            await processBlob(blobs[0]);
        }
    }, []);

    const handleAddClick = useCallback(() => {
        serviceSync.showAddUnitMethodPopup(handleAiDecode, handleManual);
    }, [handleAiDecode, handleManual]);

    const isPanelOpen = openedPanel === "units";

    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isPanelOpen) {
            if (scrollRef.current) {
                scrollRef.current.scrollTo({ top: 0, behavior: "instant" });
            }
        }
    }, [isPanelOpen]);

    return (
        <PanelSlideUp open={isPanelOpen}>
            <div className="absolute-frame bg-white flex flex-col">
                <div className="basis-[70px] bg-[#f6f6f6] border-b border-gray-300 flex justify-center items-center font-bold text-gray-700 relative text-[19px]">
                    <span className="relative top-[1px]">{selectionMode ? 'Select Unit' : 'Units'}</span>

                    {!selectionMode && (
                        <div className="absolute-frame flex items-center pl-[6vw]">
                            <div className="relative">
                                <Icon className="relative top-[4px]" name="bx-menu" size="32px" />
                                <EventPane overlapX={7} overlapBottom={7} onClick={handleMenuClick} />
                            </div>
                        </div>
                    )}

                    {selectionMode && (
                        <div className="absolute-frame flex items-center justify-end pr-[6vw] md:pr-[25px]">
                            <div className="relative">
                                <Icon className="relative top-[2px]" name="bx-x" size="32px" />
                                <EventPane overlapX={7} overlapY={7} onClick={handleCloseClick} />
                            </div>
                        </div>
                    )}
                    <UnitSearch />
                </div>
                <div className="flex-grow relative">
                    <div ref={scrollRef} className="absolute-frame overflow-y-auto">
                        {filteredTrailers.length > 0 ? (
                            filteredTrailers.map((trailer) => (
                                <UnitListItem
                                    key={trailer.id}
                                    trailer={trailer}
                                    onClick={() => {
                                        if (selectionMode) {
                                            serviceSync.closeUnitSelectionPanel(trailer.id);
                                        } else {
                                            setViewUnitPopupId(trailer.id);
                                        }
                                    }}
                                />
                            ))
                        ) : (
                            <UnitListEmpty />
                        )}
                    </div>
                    {!selectionMode && isPanelOpen && (
                        <>
                            <div className="absolute bottom-[30px] right-[30px]">
                                <div
                                    className="w-[60px] h-[60px] bg-[#caa24e] active:bg-[#8b6f32] rounded-full flex items-center justify-center text-white shadow-lg"
                                    onClick={handleAddClick}
                                >
                                    <Icon name="bx-plus" size="40px" />
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </PanelSlideUp>
    );
}