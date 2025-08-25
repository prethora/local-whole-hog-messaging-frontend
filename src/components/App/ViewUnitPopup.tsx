import { useAtom } from "jotai";
import { atomStore, serviceSync } from "../../services/sync.service";
import PanelSlideUp from "../commons/PanelSlideUp";
import Icon from "../commons/Icon";
import EventPane from "../commons/EventPane";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import AsyncImage from "../commons/AsyncImage";
import NoImage from "../commons/NoImage";
import CustomSelect from "../commons/CustomSelect";
import { libSdk } from "../../lib/sdk";
import { s } from "../../lib/styler";

export default function ViewUnitPopup() {
    const [trailerOptions] = useAtom(serviceSync.atomTrailerOptions);
    const [viewUnitId, setViewUnitId] = useAtom(serviceSync.atomViewUnitPopupId);
    const [_, setViewUnitImagesPopupId] = useAtom(serviceSync.atomViewUnitImagesPopupId);
    const [trailers] = useAtom(serviceSync.atomTrailers);
    const [locations] = useAtom(serviceSync.atomLocations);
    const [proxies] = useAtom(serviceSync.atomProxies);

    const trailer = trailers.find(t => t.id === viewUnitId);

    const [selectedFbUser, setSelectedFbUser] = useState('');

    const handleCloseClick = useCallback(() => {
        setViewUnitId("");
    }, [setViewUnitId]);

    const handleImageClick = useCallback(() => {
        if (trailer && trailer.photos.length > 1) {
            setViewUnitImagesPopupId(trailer.id);
        }
    }, [trailer, setViewUnitImagesPopupId]);

    const handleEditClick = useCallback(() => {
        if (trailer) {
            atomStore.set(serviceSync.atomCreateEditUnitPopupState, { mode: 'edit', trailerId: trailer.id });
        }
    }, [trailer]);

    const handleDeleteClick = useCallback(() => {
        if (trailer) {
            atomStore.set(serviceSync.atomConfirmationModalState, {
                title: "Delete Unit",
                message: `Are you sure you want to delete "${trailer.title}"? This action cannot be undone.`,
                buttons: [
                    { text: "Cancel", onClick: () => { } },
                    {
                        text: "Delete", onClick: () => {
                            serviceSync.showProcessingPopup({
                                caption: "Deleting unit...",
                                promiseFactory: async () => {
                                    const success = await serviceSync.deleteTrailer(trailer.id);
                                    if (!success) {
                                        throw new Error("Failed to delete the unit. Retry?");
                                    }
                                },
                                onComplete: () => {
                                    handleCloseClick(); // Close the view popup
                                }
                            });
                        }
                    }
                ]
            });
        }
    }, [trailer, handleCloseClick]);

    const featuredImageUrl = trailer ? serviceSync.getFeaturedImageUrl(trailer) : '';

    const formatPrice = (price: string) => {
        const num = parseFloat(price);
        if (isNaN(num)) return '(unknown)';
        return `${num.toFixed(2)}`;
    };

    const priceDisplay = (() => {
        if (!trailer) return '(unknown)';
        if (trailer.sale_price) {
            return `ON SALE: ${formatPrice(trailer.sale_price)}`;
        }
        if (trailer.price) {
            return formatPrice(trailer.price);
        }
        return '(unknown)';
    })();

    const formatLength = (ft: string, inches: string) => {
        const ftNum = parseFloat(ft);
        const inNum = parseFloat(inches);
        if (isNaN(ftNum) && isNaN(inNum)) return '(unknown)';

        let parts = [];
        if (!isNaN(ftNum) && ftNum > 0) parts.push(`${ftNum} ft`);
        if (!isNaN(inNum) && inNum > 0) parts.push(`(${inNum} in)`);

        return parts.join(' ') || '(unknown)';
    };

    const formatMake = (make: string, makeOther: string) => {
        if (make === "other") {
            return makeOther;
        }
        else {
            return trailerOptions.trailer_make[make];
        }
    };

    const getTrailerType = (trailerType: string) => trailerOptions.trailer_type[trailerType] || "(unknown)";

    const DetailRow = ({ label, value }: { label: string, value: React.ReactNode }) => (
        <div className="flex justify-between items-start p-[10px] odd:bg-gray-100 even:bg-white text-[13px]">
            <span className="font-bold text-gray-700">{label}</span>
            <span className="text-gray-800 text-right">{value}</span>
        </div>
    );

    const isValidUrl = (url: string) => {
        if (!url) return false;
        try {
            new URL(url);
            return true;
        } catch (_) {
            return false;
        }
    };

    const fbStatus = useMemo(() => {
        const link = trailer?.facebook_marketplace_link || '';
        if (!link) return 'Not Posted';
        if (link.toLowerCase().includes('sent to facebook marketplace')) return 'Processing...';
        if (link.toLowerCase().includes('failed to post')) return 'Failed';
        if (isValidUrl(link)) return 'Posted';
        return 'Not Posted';
    }, [trailer?.facebook_marketplace_link]);

    const fbUserOptions = useMemo(() => {
        if (!proxies) return {};
        const options: { [value: string]: string } = {};
        Object.entries(proxies).forEach(([proxyKey, proxyData]) => {
            proxyData.facebook.forEach(fbUser => {
                options[fbUser] = `${fbUser} (${proxyKey})`;
            });
        });
        return options;
    }, [proxies]);

    useEffect(() => {
        const userOptions = Object.keys(fbUserOptions);
        if (userOptions.length > 0 && !selectedFbUser) {
            setSelectedFbUser(userOptions[0]);
        }
    }, [fbUserOptions, selectedFbUser]);

    const handleCreatePost = useCallback(() => {
        if (!trailer || !selectedFbUser) return;

        serviceSync.showProcessingPopup({
            caption: "Creating post job...",
            promiseFactory: async () => {
                await libSdk.sendTrailerToFb(trailer.id, selectedFbUser);
            },
            onComplete: () => { }
        });
    }, [trailer, selectedFbUser]);

    return (
        <PanelSlideUp open={!!trailer} isPopup>
            <div className="absolute-frame bg-white flex flex-col">
                <div className="basis-[70px] bg-[#f6f6f6] border-b border-gray-300 flex justify-center items-center font-bold text-gray-700 relative text-[19px]">
                    <span className="relative top-[1px]">View Unit</span>
                    <div className="absolute-frame flex items-center justify-end pr-[6vw]">
                        <div className="flex items-center">
                            <div className="relative">
                                <Icon className="relative top-[2px]" name="bx-x" size="32px" />
                                <EventPane overlapX={7} overlapY={7} onClick={handleCloseClick} />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex-grow relative">
                    <div className="absolute-frame overflow-y-auto">
                        {trailer && (
                            <div className="pb-[30px]">
                                <div className="p-[20px]">
                                    <div
                                        className={`relative ${trailer.photos.length > 1 ? 'cursor-pointer' : ''}`}
                                    >
                                        {featuredImageUrl !== '' && <AsyncImage relativeUrl={featuredImageUrl} alt={trailer.title} className="w-full h-auto" />}
                                        {!featuredImageUrl && (<>
                                            <div className="w-full aspect-video">
                                                <NoImage widthClassname="w-[50px]" />
                                            </div>
                                        </>)}


                                        {trailer.photos.length > 1 && (
                                            <>
                                                <div className="absolute bottom-3 border-gray-300 border right-3 bg-[#caa24e] text-white rounded-full flex items-center justify-center w-8 h-8 text-sm font-bold">
                                                    {trailer.photos.length}
                                                </div>
                                                <EventPane overlapAll={0} onClick={handleImageClick} />
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="pb-[15px] px-[20px] flex justify-end gap-[15px] text-[#caa24e]">
                                    <div className="relative">
                                        <Icon className="relative top-[2px]" name="bxs-edit" size="28px" />
                                        <EventPane overlapAll={5} onClick={handleEditClick} />
                                    </div>
                                    <div className="relative">
                                        <Icon className="relative top-[2px]" name="bxs-trash" size="28px" />
                                        <EventPane overlapAll={5} onClick={handleDeleteClick} />
                                    </div>
                                </div>

                                <div className="px-[20px] pb-[20px]">
                                    <h2 className="text-xl font-bold text-gray-800">{trailer.title}</h2>
                                </div>

                                <div className="text-[14px] border-t border-gray-200 mx-[20px]">
                                    <DetailRow label="Price" value={priceDisplay} />
                                    <DetailRow label="Stock #" value={trailer.stock_number || '(unknown)'} />
                                    <DetailRow label="VIN" value={trailer.vin || '(unknown)'} />
                                    <DetailRow label="Location" value={locations.find(l => l.id === trailer.location)?.title || '(unknown)'} />
                                    <DetailRow label="Condition" value={trailer.condition || '(unknown)'} />
                                    {(trailer.trailer_type || []).length > 0 && (
                                        <DetailRow label={`Type`} value={
                                            <>
                                                {(trailer.trailer_type || []).map((x, index) => <div key={index}>{getTrailerType(x)}</div>)}
                                            </>
                                        } />
                                    )}
                                    <DetailRow label="Axles" value={trailer.axles || '(unknown)'} />
                                    <DetailRow label="GVWR" value={trailer.gvwr || '(unknown)'} />
                                    <DetailRow label="GAWR" value={trailer.gawr || '(unknown)'} />
                                    <DetailRow label="Length" value={formatLength(trailer.length_ft, trailer.length_in)} />
                                    <DetailRow label="Width" value={formatLength(trailer.width_ft, trailer.width_in)} />
                                    <DetailRow label="Model Year" value={trailer.model_year || '(unknown)'} />
                                    <DetailRow label="Make" value={formatMake(trailer.trailer_make, trailer.trailer_make_other) || '(unknown)'} />
                                    <DetailRow label="Model" value={trailer.trailer_model || '(unknown)'} />
                                    <DetailRow label="Display On Web" value={(trailer.display_on_website === "1") ? "Yes" : "No"} />
                                </div>

                                <div className={s("px-[20px]", {}, [
                                    ["pt-[26px]", "pt-[18px]", (trailer.trailer_type || []).length > 0]
                                ])}>
                                    <div className="bg-gray-100 border border-gray-200 p-4 flex flex-col items-center gap-3">
                                        <h3 className="font-bold text-gray-700">Facebook Marketplace</h3>
                                        <p className={s("text-sm text-[18px]", {
                                            "text-blue-400": fbStatus === "Not Posted",
                                            "text-green-500": fbStatus === "Posted",
                                            "text-red-400": fbStatus === "Failed"
                                        })}><span className="font-semibold">{fbStatus}</span></p>

                                        {fbStatus === 'Not Posted' && (
                                            <>
                                                {Object.keys(fbUserOptions).length === 0 ? (
                                                    <div className="text-center w-full">
                                                        <p className="text-red-600 text-xs mb-2">You do not have any configured Facebook accounts. Please log in to the admin area to add one.</p>
                                                        <button disabled className="w-full flex items-center justify-center gap-2 bg-gray-400 text-white font-bold py-2 px-4 rounded cursor-not-allowed">
                                                            Create Post
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="w-full flex flex-col gap-3">
                                                        <CustomSelect
                                                            value={selectedFbUser}
                                                            onChange={setSelectedFbUser}
                                                            options={fbUserOptions}
                                                            popupTitle="Select Facebook Account"
                                                        />
                                                        <button onClick={handleCreatePost} className="w-full flex items-center justify-center gap-2 bg-[#caa24e] text-white font-bold py-2 px-4 rounded hover:bg-[#caa24e]/90 active:bg-[#8b6f32] transition-colors">
                                                            <Icon className="relative top-[3px]" name="bx-message-square-add" size="20px" />
                                                            <span>Post to Facebook</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        {fbStatus === 'Posted' && (
                                            <a href={trailer.facebook_marketplace_link} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 bg-[#caa24e] text-white font-bold py-2 px-4 rounded hover:bg-[#caa24e]/90 active:bg-[#8b6f32] transition-colors">
                                                <Icon className="relative top-[2px]" name="bx-link-external" size="20px" />
                                                <span>View Post</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PanelSlideUp>
    );
}