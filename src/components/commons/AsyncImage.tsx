import React, { useEffect, useRef, useState } from 'react';
import { serviceSync } from '../../services/sync.service';
import { useSingleEffect } from '../../lib/hooks/SingleEffect.hook';

export type AsyncImageProps = {
    relativeUrl: string;
    className?: string;
    alt?: string;
    onReady?: () => void;
    placeholderClassName?: string;
    debug?: string;
};

export default function AsyncImage({
    relativeUrl,
    className,
    alt,
    onReady,
    placeholderClassName = 'w-full h-full bg-gray-300 animate-pulse',
    debug
}: AsyncImageProps) {
    const [blobUrl, setBlobUrl] = useState<string | null>(null);
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;

    useEffect(() => {
        let isMounted = true;
        setBlobUrl(null); // Reset on url change

        if (relativeUrl) {
            serviceSync.getBlobUrlForRelativeUrl(relativeUrl)
                .then(resolvedBlobUrl => {
                    if (isMounted) {
                        setBlobUrl(resolvedBlobUrl);
                        onReadyRef.current?.();
                    }
                })
                .catch(err => {
                    console.error("Failed to get blob url for image", err);
                    if (isMounted) {
                        setBlobUrl(null); // Ensure it's null on error
                    }
                });
        }

        return () => {
            isMounted = false;
        };
    }, [relativeUrl]);

    if (!blobUrl) {
        return <div className={placeholderClassName}></div>;
    }

    return <img src={blobUrl} className={className} alt={alt} />;
}