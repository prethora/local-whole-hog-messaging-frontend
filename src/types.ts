export type ConversationHeader = {
    id: string;
    name: string;
    lastMessage: string;
    timestamp: number;
};

export type ThreadMessageDirection = "from" | "to";

export type ThreadMessage = {
    local_id: string;
    direction: ThreadMessageDirection;
    message: string;
    media?: string;
    mediaBlobUrl?: MediaBlobUrl;
    timestamp: number;
    failed?: boolean;
    sending?: boolean;
};

export type MediaBlob = {
    url: string;
    blob: Blob;
    type: "image";
    aspectRatio?: number;
};

export type MediaBlobUrl = {
    url: string;
    blobUrl: string;
    type: "image";
    aspectRatio?: number;
};