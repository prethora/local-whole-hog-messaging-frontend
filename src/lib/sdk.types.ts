import { ConversationRecord, MessageRecord, ActionRecord } from "../services/sync.types";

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

export interface UpdateResponse {
    conv: Conversations;
    msg: Messages;
    action: Actions;
    categories?: { [id: string]: string };
    category_list_hash?: string;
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
    categories?: { [id: string]: string };
    category_list_hash?: string;
}

export interface UpdateStreamMessageNewLatestIds {
    type: "new_latest_ids";
    latestConversationId: string;
    latestMessageId: string;
    latestActionId: string;
}

export type UpdateStreamMessage =
    UpdateStreamMessageNetworkStatus |
    UpdateStreamMessageFirstLoadProgress |
    UpdateStreamMessageNewRecords |
    UpdateStreamMessageNewLatestIds;