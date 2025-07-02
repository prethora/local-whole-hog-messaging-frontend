export type SyncStoreFlexIndexInternal = {
    [key: string]: string;
};

export interface SyncStore {
    latestConversationId: string;
    latestMessageId: string;
    latestActionId: string;
    conversations: {
        [conv_id: string]: {
            conversation: ConversationRecord;
            messages: MessageRecord[];
            tmpIdMap: { [localId: string]: number };
        }
    };
    pendingActions: ActionRecord[];
    failedMessages: { [id: string]: boolean };
    sendingMessages: { [id: string]: boolean };
    messagesToConversationMap: { [id: string]: string };
    flexIndexInternal: SyncStoreFlexIndexInternal;
};

export interface SyncDraftStore {
    drafts: { [conv_id: string]: string };
};

export interface ConversationRecord {
    id: string;
    from_num: string;
    first_name: string;
    last_name: string;
}

export interface MessageRecord {
    local_counter?: number;
    id: string;
    conv_id: string;
    direction: "from" | "to";
    text: string;
    media?: string;
    timestamp: number;
    local_id: string;
}

export interface ActionRecord {
    id: string;
    actionJson: string;
    timestamp: number;
    device_id: string;
}

export interface ActionDirectiveNameChange {
    type: "name_change";
    conv_id: string;
    first_name: string;
    last_name: string
}

export interface ActionDirectiveMessageStatus {
    type: "message_status";
    local_id: string;
    status: "failed" | "delivered";
}

export interface ActionDirectiveConvCategorySet {
    type: "conv_category_set";
    conv_id: string;
    category_id: string | null;
}

export interface ActionDirectiveSubscriptionToggled {
    type: "user_category_subscription_toggled";
    user_id: string;
    category_id: string;
    state: "ON" | "OFF";
}

export type ActionDirective = ActionDirectiveNameChange |
    ActionDirectiveMessageStatus |
    ActionDirectiveConvCategorySet |
    ActionDirectiveSubscriptionToggled;