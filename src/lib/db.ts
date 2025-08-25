import Dexie from 'dexie';
import { ActionRecord, ConversationRecord, LocationRecord, MessageRecord, SyncStoreFlexIndexInternal, TrailerRecord } from '../services/sync.types';
import { MediaBlob } from '../types';
import { BackgroundQueueRecord } from './background-queue.types';

export interface ConversationCategoryRecord {
    conv_id: string;
    category_id: string;
}

export interface UserCategorySubscriptionRecord {
    user_id: string;
    category_id: string;
}

export class WHMessagingDB extends Dexie {
    conversations!: Dexie.Table<ConversationRecord, string>;
    messages!: Dexie.Table<MessageRecord, number>;
    pendingMediaMessages!: Dexie.Table<{ id?: number; url: string; message: MessageRecord }, number>;
    drafts!: Dexie.Table<{ conv_id: string, text: string, mediaBlobIds: number[], attachedUnitId?: string }, string>;
    draftMediaBlobs!: Dexie.Table<{ id?: number; blob: Blob, ext: string }, number>;
    pendingActions!: Dexie.Table<ActionRecord, string>;
    failedMessages!: Dexie.Table<{ id: string }, string>;
    sendingMessages!: Dexie.Table<{ id: string }, string>;
    meta!: Dexie.Table<{ key: string, value: any }, string>;
    flexMeta!: Dexie.Table<{ key: string, data: string }, string>;
    flex_trailers_meta!: Dexie.Table<{ key: string, data: string }, string>;
    mediaBlobs!: Dexie.Table<MediaBlob, string>;
    mediaQueue!: Dexie.Table<{ url: string, failed: number }, string>;
    backgroundQueue!: Dexie.Table<BackgroundQueueRecord, number>;
    conversation_categories!: Dexie.Table<ConversationCategoryRecord, string>;
    user_category_subscriptions!: Dexie.Table<UserCategorySubscriptionRecord, [string, string]>;
    firebase_subscriptions!: Dexie.Table<{ topic: string; state: boolean }, string>;
    trailers!: Dexie.Table<TrailerRecord, string>;
    locations!: Dexie.Table<LocationRecord, string>;

    constructor(dbName: string) {
        super(dbName);
        this.version(1).stores({
            conversations: "id",
            messages: "++local_counter, conv_id, local_id, timestamp",
            pendingMediaMessages: "++id, url",
            drafts: "conv_id",
            draftMediaBlobs: "++id",
            pendingActions: "id, timestamp",
            failedMessages: "id",
            sendingMessages: "id",
            meta: "key",
            flexMeta: "key",
            mediaBlobs: "url",
            mediaQueue: "url, failed",
            backgroundQueue: "++id",
            conversation_categories: "conv_id",
            user_category_subscriptions: "[user_id+category_id]",
            firebase_subscriptions: "topic",
        });
        this.version(2).stores({
            trailers: "id, timestamp",
            locations: "id",
            flex_trailers_meta: "key",
        });
    }

    async reset() {
        this.close();
        await Dexie.delete(this.name);
        await this.open();
    }
}