export interface SetConversationCategoryRequest {
    type: "setConversationCategory";
    convId: string;
    categoryId: string;
}

export interface ToggleUserCategorySubscriptionRequest {
    type: "toggleUserCategorySubscription";
    categoryId: string;
    state: "ON" | "OFF";
}

export type BackgroundRequest =
    | SetConversationCategoryRequest
    | ToggleUserCategorySubscriptionRequest;

export interface BackgroundQueueRecord {
    id?: number; // Auto-incrementing primary key
    requestJson: string; // JSON string of BackgroundRequest
}