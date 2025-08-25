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

export interface PhotoRecord {
    id: string;
    url: string;
}

export interface TrailerRecord {
    id: string;
    title: string;
    content: string;
    post_status: string;
    timestamp: number;

    //PHOTOS
    photos: PhotoRecord[];
    featured_product_image: string; // This is now an ID

    //GENERAL INFORMATION
    location: string;
    status: string;
    condition: string;
    trailer_type: string[];
    vin: string;
    stock_number: string;
    model_year: string;
    trailer_make: string;
    trailer_make_other: string;
    trailer_model: string;
    color: string;

    //COST
    cost: string;
    recommended_msrp: string;
    price: string;
    cash_price: string;
    sale_price: string;

    //SPECIFICATIONS
    axles: string;
    gvwr: string;
    gawr: string;
    empty_weight: string;
    payload: string;
    length_ft: string;
    length_in: string;
    width_ft: string;
    width_in: string;
    total_height_ft: string;
    total_height_in: string;
    inner_height_ft: string;
    inner_height_in: string;

    //MARKETING    
    description: string;

    //SOCIAL
    facebook_marketplace_link: string;
    craigslist_marketplace_link: string;

    display_on_website: string;
}

export interface LocationRecord {
    id: string;
    title: string;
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

export interface ActionDirectiveTrailerUpdate {
    type: "trailer_update";
    trailer_id: string;
    delta: Partial<TrailerRecord>;
}

export type ActionDirective = ActionDirectiveNameChange |
    ActionDirectiveMessageStatus |
    ActionDirectiveConvCategorySet |
    ActionDirectiveSubscriptionToggled |
    ActionDirectiveTrailerUpdate;

export type TrailerOptions = {
    status: { [key: string]: string };
    trailer_make: { [key: string]: string };
    trailer_type: { [key: string]: string };
};

export interface Proxies {
    [proxyKey: string]: {
        facebook: string[];
        craigslist: string[];
    };
}

export type CreateUnitState = { mode: 'create'; prefill?: Partial<Omit<TrailerRecord, 'id' | 'timestamp'>> };
export type EditUnitState = { mode: 'edit'; trailerId: string };
export type CreateEditUnitPopupStateAtom = CreateUnitState | EditUnitState | null;

export type TrailerCreationData = Omit<TrailerRecord, 'id' | 'timestamp'>;