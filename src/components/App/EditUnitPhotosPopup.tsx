import { useAtom } from "jotai";
import { atomStore, serviceSync } from "../../services/sync.service";
import PanelSlideUp from "../commons/PanelSlideUp";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../commons/Icon";
import EventPane from "../commons/EventPane";
import { PhotoRecord } from "../../services/sync.types";
import { libMisc } from "../../lib/misc";
import { libSdk } from "../../lib/sdk";
import AsyncImage from "../commons/AsyncImage";
import Loader from "../commons/Loader";
import { s } from "../../lib/styler";
import { getImageBlobs } from "../../lib/image-picker";

const ControlButton: React.FC<{
    iconName: string;
    onClick?: () => void;
    disabled?: boolean;
    className?: string;
    iconColor?: string;
    bgColor?: string;
    iconClassName?: string;
}> = ({ iconName, onClick, disabled, className, iconColor = "#caa24e", bgColor = "bg-white", iconClassName = "" }) => (
    <div
        className={s(
            `absolute w-[32px] h-[32px] rounded-full flex items-center justify-center shadow-md overflow-hidden ${bgColor} ${className}`,
            { "cursor-pointer": !disabled, "opacity-50 cursor-not-allowed": !!disabled }
        )}
        onClick={disabled ? undefined : onClick}
    >
        <Icon activeExpand={100} className={iconClassName} name={iconName} size="20px" color={iconColor} disabled={disabled} />
    </div>
);

export default function EditUnitPhotosPopup() {
    const [popupState, setPopupState] = useAtom(serviceSync.atomEditUnitPhotosPopupState);
    const [photos, setPhotos] = useState<PhotoRecord[]>([]);
    const [featuredImage, setFeaturedImage] = useState<string>("");
    const [initialState, setInitialState] = useState<{ photos: PhotoRecord[]; featured_product_image: string } | null>(null);
    const [transitionState, setTransitionState] = useState<Map<string, string>>(new Map());
    const uploadCancellationRef = useRef<Map<string, { cancelled: boolean; blob: Blob }>>(new Map());
    const lastPopupStateRef = useRef<any>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const isUploading = useMemo(() => photos.some(p => p.id === '0'), [photos]);
    const hasFailedUploads = useMemo(() => photos.some(p => p.id === '-1'), [photos]);
    const isDirty = useMemo(() => {
        if (!initialState) return false;
        return JSON.stringify({ photos, featured_product_image: featuredImage }) !== JSON.stringify(initialState);
    }, [photos, featuredImage, initialState]);

    useEffect(() => {
        if (lastPopupStateRef.current !== popupState) {
            if (popupState) {
                const { initialState: newInitialState } = popupState;
                setPhotos(JSON.parse(JSON.stringify(newInitialState.photos)));
                setFeaturedImage(newInitialState.featured_product_image);
                setInitialState(newInitialState);
                setTransitionState(new Map());
                uploadCancellationRef.current.clear();
                scrollRef.current?.scrollTo(0, 0);
            } else {
                setPhotos([]);
                setFeaturedImage("");
                setInitialState(null);
            }
        }
        lastPopupStateRef.current = popupState;
    }, [popupState]);

    const handleClose = useCallback(() => {
        if (isDirty) {
            atomStore.set(serviceSync.atomConfirmationModalState, {
                title: 'Unsaved Changes',
                message: 'Are you sure? Unsaved changes will be lost.',
                buttons: [
                    { text: 'Cancel', onClick: () => { } },
                    {
                        text: 'Discard',
                        onClick: () => {
                            uploadCancellationRef.current.forEach(val => (val.cancelled = true));
                            setPopupState(null);
                        },
                    },
                ],
            });
        } else {
            setPopupState(null);
        }
    }, [isDirty, setPopupState]);

    const handleDone = useCallback(() => {
        if (isUploading || hasFailedUploads) return;
        popupState?.onDone({ photos, featured_product_image: featuredImage });
        setPopupState(null);
    }, [isUploading, hasFailedUploads, popupState, photos, featuredImage, setPopupState]);

    const handleFileUpload = async (blobs: Blob[] | null) => {
        if (!blobs) return;

        const wasInitiallyEmpty = photos.length === 0;

        for (const [index, blob] of blobs.entries()) {
            const blobUrl = URL.createObjectURL(blob);

            uploadCancellationRef.current.set(blobUrl, { cancelled: false, blob });

            const newPhoto: PhotoRecord = { id: '0', url: blobUrl };
            setPhotos(prevPhotos => [...prevPhotos, newPhoto]);

            if (wasInitiallyEmpty && index === 0) {
                setFeaturedImage(blobUrl);
            }

            libSdk.uploadImage(blob).then(result => {
                const uploadInfo = uploadCancellationRef.current.get(blobUrl);
                if (uploadInfo?.cancelled) return;

                if (result) {
                    const { id: newId, path: newPath } = result;
                    serviceSync.mediaQueueProcessor.queue(newPath);
                    setTransitionState(prev => new Map(prev).set(newId, blobUrl));
                    setPhotos(prevPhotos => {
                        const newPhotos = prevPhotos.map(p =>
                            p.url === blobUrl ? { id: newId, url: newPath } : p
                        );
                        // If this uploading image was featured, update the featuredImage state to the new server ID
                        setFeaturedImage(prev => (prev === blobUrl) ? newId : prev);
                        return newPhotos;
                    });
                } else {
                    setPhotos(prevPhotos =>
                        prevPhotos.map(p => (p.url === blobUrl ? { ...p, id: '-1' } : p))
                    );
                }
            });
        }
    };

    const handleRetryUpload = (blobUrl: string) => {
        const uploadInfo = uploadCancellationRef.current.get(blobUrl);
        if (!uploadInfo) return;

        setPhotos(prev => prev.map(p => p.url === blobUrl ? { ...p, id: '0' } : p));

        libSdk.uploadImage(uploadInfo.blob).then(result => {
            if (uploadCancellationRef.current.get(blobUrl)?.cancelled) return;
            if (result) {
                const { id: newId, path: newPath } = result;
                serviceSync.mediaQueueProcessor.queue(newPath);
                setTransitionState(prev => new Map(prev).set(newId, blobUrl));
                setPhotos(prevPhotos => {
                    const newPhotos = prevPhotos.map(p =>
                        p.url === blobUrl ? { id: newId, url: newPath } : p
                    );
                    if (featuredImage === blobUrl) {
                        setFeaturedImage(newId);
                    }
                    return newPhotos;
                });
            } else {
                setPhotos(prevPhotos =>
                    prevPhotos.map(p => (p.url === blobUrl ? { ...p, id: '-1' } : p))
                );
            }
        });
    };

    const handleDelete = (index: number) => {
        const photoToDelete = photos[index];
        const isFeatured = featuredImage === photoToDelete.id || featuredImage === photoToDelete.url;

        if (photoToDelete.id === '0' && uploadCancellationRef.current.has(photoToDelete.url)) {
            uploadCancellationRef.current.get(photoToDelete.url)!.cancelled = true;
        }

        const newPhotos = photos.filter((_, i) => i !== index);
        setPhotos(newPhotos);

        if (isFeatured) {
            if (newPhotos.length > 0) {
                const newFeatured = newPhotos[0];
                setFeaturedImage(newFeatured.id > '0' ? newFeatured.id : newFeatured.url);
            } else {
                setFeaturedImage("");
            }
        }
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= photos.length) return;

        const newPhotos = [...photos];
        const temp = newPhotos[index];
        newPhotos[index] = newPhotos[newIndex];
        newPhotos[newIndex] = temp;
        setPhotos(newPhotos);
    };

    const handleSetFeatured = (photo: PhotoRecord) => {
        setFeaturedImage(photo.id > '0' ? photo.id : photo.url);
    };

    return (
        <PanelSlideUp open={!!popupState} isPopup>
            <div className="absolute-frame bg-black flex flex-col">
                <div className="basis-[70px] bg-black border-b border-gray-700 flex justify-center items-center font-bold text-white relative text-[19px]">
                    <span className="relative top-[1px]">Edit Images</span>
                    <div className="absolute-frame flex items-center justify-end pr-[6vw]">
                        <div className="relative">
                            <Icon className="relative top-[2px]" name="bx-x" size="32px" color="white" />
                            <EventPane overlapX={7} overlapY={7} onClick={handleClose} />
                        </div>
                    </div>
                </div>

                <div className="flex-grow relative bg-black">
                    <div ref={scrollRef} className="absolute-frame overflow-y-auto p-[15px] pb-[100px]">
                        <div className="flex flex-col gap-[20px]">
                            {photos.map((photo, index) => {
                                const isFeatured = featuredImage === photo.id || featuredImage === photo.url;
                                const isTransitioning = transitionState.has(photo.id);
                                const localUrl = isTransitioning ? transitionState.get(photo.id)! : photo.url;

                                return (
                                    <div key={(parseInt(photo.id) > 0) ? photo.id : photo.url} className="relative aspect-video bg-gray-800 rounded-md overflow-hidden">
                                        {/* Image Content */}
                                        {parseInt(photo.id) > 0 ? (
                                            <>
                                                {isTransitioning && (
                                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                                        <img src={localUrl} className="w-full h-full object-contain" />
                                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader color="white" /></div>
                                                    </div>
                                                )}
                                                <AsyncImage
                                                    debug="bob"
                                                    relativeUrl={photo.url}
                                                    className={s("w-full h-full object-contain transition-opacity duration-300", {}, [["opacity-0", "opacity-100", isTransitioning]])}
                                                    onReady={() => setTransitionState(prev => {
                                                        const newMap = new Map(prev);
                                                        newMap.delete(photo.id);
                                                        return newMap;
                                                    })}
                                                />
                                            </>
                                        ) : (
                                            <>
                                                <img src={photo.url} className="w-full h-full object-contain" />
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                                    {photo.id === '0' && <Loader color="white" />}
                                                    {photo.id === '-1' && (
                                                        <div className="text-center text-white">
                                                            <Icon name="bx-refresh" size="48px" onClick={() => handleRetryUpload(photo.url)} />
                                                            <p className="text-xs mt-2">An error occurred</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        {/* Featured Border */}
                                        {isFeatured && <div className="absolute inset-0 border-[4px] border-[#caa24e] pointer-events-none rounded-md"></div>}

                                        {/* Controls */}
                                        <ControlButton
                                            iconClassName="relative top-[2px]"
                                            iconName={isFeatured ? "bxs-pin" : "bx-pin"}
                                            bgColor={isFeatured ? "bg-[#caa24e]" : "bg-white"}
                                            iconColor={isFeatured ? "#fff" : "#666"}
                                            onClick={() => handleSetFeatured(photo)}
                                            className="top-3 left-3"
                                        />
                                        {index > 0 && <ControlButton iconClassName="relative top-[2px]" iconName="bx-chevron-up" onClick={() => handleMove(index, 'up')} className="top-3 right-3" />}
                                        <ControlButton iconClassName="relative top-[2px]" iconName="bxs-trash" onClick={() => handleDelete(index)} className="bottom-3 left-3" />
                                        {index < photos.length - 1 && <ControlButton iconClassName="relative top-[2px]" iconName="bx-chevron-down" onClick={() => handleMove(index, 'down')} className="bottom-3 right-3" />}
                                    </div>
                                );
                            })}
                            <div
                                className="relative aspect-video bg-gray-800 rounded-md flex items-center justify-center cursor-pointer"

                            >
                                <Icon name="bx-plus" size="48px" color="white" />
                                <EventPane overlapAll={0} onClick={async () => {
                                    const blobs = await getImageBlobs({ multi: true, recommendLandscape: true });
                                    handleFileUpload(blobs);
                                }} />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-4 bg-black border-t border-gray-700">
                    <button
                        onClick={handleDone}
                        disabled={isUploading || hasFailedUploads}
                        className="w-full py-3 text-white font-bold rounded-md bg-[#caa24e] active:bg-[#8b6f32] disabled:bg-gray-600"
                    >
                        Done
                    </button>
                </div>
            </div>
        </PanelSlideUp>
    );
}