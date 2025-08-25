import { ConversationRecord, LocationRecord, MessageRecord, TrailerRecord } from "../services/sync.types";
import { MediaBlobUrl } from "../types";

export type FastDataMessages = {
    [conv_id: string]: MessageRecord[];
};

export type FastDataMessageLoadedTimestamps = {
    [conv_id: string]: number;
};

export type FastDataDrafts = {
    [conv_id: string]: {
        text: string;
        mediaBlobIds: number[];
        attachedUnitId?: string;
    };
};

export type FastDataMessageToConversation = {
    [message_id: string]: string;
};

export type FastDataConversations = {
    [conv_id: string]: ConversationRecord;
};

export type FastDataFailedSendingMap = {
    [message_id: string]: boolean;
};

export type FastDataMediaBlobUrls = {
    [url: string]: MediaBlobUrl;
};

export type FastDataDraftMediaBlobUrls = {
    [id: number]: { blob: Blob; ext: string; url: string };
};

export type FastDataCategoriesMap = {
    [categoryId: string]: {
        longForm: string;
        shortForm: string;
    };
};

export type FastDataConversationCategories = {
    [conv_id: string]: string; // category_id
};

export type FastDataUserCategorySubscriptions = {
    [user_id: string]: string[]; // list of category_ids
};

export type FastDataTrailers = {
    [trailer_id: string]: TrailerRecord;
};

export type FastDataLocations = {
    [location_id: string]: LocationRecord;
};