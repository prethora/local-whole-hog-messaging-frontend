import { ConversationRecord, MessageRecord, ActionRecord, TrailerRecord, LocationRecord, TrailerOptions, Proxies } from "../services/sync.types";

export interface Conversations {
    count: number;
    finalId: string;
    records: ConversationRecord[];
}

export interface Messages {
    count: number;
    finalId: string;
    records: MessageRecord[];
}

export interface Actions {
    count: number;
    finalId: string;
    records: ActionRecord[];
}

export interface Trailers {
    count: number;
    finalId: string;
    records: TrailerRecord[];
}

export interface Locations {
    count: number;
    finalId: string;
    records: { id: string; title: string; }[];
}

export interface UpdateResponse {
    conv: Conversations;
    msg: Messages;
    action: Actions;
    trailer: Trailers;
    location: Locations;
    categories?: { [id: string]: string };
    category_list_hash?: string;
    trailer_options?: TrailerOptions;
    trailer_options_hash?: string;
    proxies?: Proxies;
    proxies_list_hash?: string;
}

export interface UpdateStreamMessageNetworkStatus {
    type: "network_status";
    status: "online" | "offline";
}

export interface UpdateStreamMessageFirstLoadProgress {
    type: "first_load_progress";
    progress: number;
    total: number;
}

export interface UpdateStreamMessageNewRecords {
    type: "new_records";
    conv: ConversationRecord[];
    msg: MessageRecord[];
    action: ActionRecord[];
    trailer: TrailerRecord[];
    location: LocationRecord[];
    categories?: { [id: string]: string };
    category_list_hash?: string;
    trailer_options?: TrailerOptions;
    trailer_options_hash?: string;
    proxies?: Proxies;
    proxies_list_hash?: string;
}

export interface UpdateStreamMessageNewLatestIds {
    type: "new_latest_ids";
    latestConversationId: string;
    latestMessageId: string;
    latestActionId: string;
    latestTrailerId: string;
    latestLocationId: string;
}

export type UpdateStreamMessage =
    UpdateStreamMessageNetworkStatus |
    UpdateStreamMessageFirstLoadProgress |
    UpdateStreamMessageNewRecords |
    UpdateStreamMessageNewLatestIds;

export type DecodedTrailerData = {
    vin: string;
    condition: string;
    trailer_make: string;
    trailer_model: string;
    model_year: string;
    axles: string;
    length_ft: string;
    length_in: string;
    gvwr: string;
    gawr: string;
    description: string;
    trailer_type: string;
};