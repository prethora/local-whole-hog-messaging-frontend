import { WHMessagingDB } from "./db";
import { BackgroundRequest, BackgroundQueueRecord, SetConversationCategoryRequest, ToggleUserCategorySubscriptionRequest } from "./background-queue.types";
import { libSdk } from "./sdk";
import { libMisc } from "./misc";

const RETRY_DELAY_MS = 5000; // Delay before retrying the queue if an item fails

export class BackgroundQueueProcessor {
    private isProcessing = false;
    private db: WHMessagingDB;

    constructor(db: WHMessagingDB) {
        this.db = db;
    }

    public async queue(request: BackgroundRequest): Promise<void> {
        const requestJson = JSON.stringify(request);
        await this.db.backgroundQueue.add({ requestJson });
        this.process(); // Trigger processing if not already active
    }

    public async process(): Promise<void> {
        if (this.isProcessing) {
            return;
        }
        this.isProcessing = true;

        try {
            while (true) {
                const nextRequestRecord = await this.db.backgroundQueue.orderBy('id').first();
                if (!nextRequestRecord || typeof nextRequestRecord.id === 'undefined') {
                    break; // Queue is empty
                }

                let requestData: BackgroundRequest;
                try {
                    requestData = JSON.parse(nextRequestRecord.requestJson) as BackgroundRequest;
                } catch (parseError) {
                    console.error("Failed to parse background request JSON, removing from queue:", nextRequestRecord.requestJson, parseError);
                    await this.db.backgroundQueue.delete(nextRequestRecord.id);
                    continue; // Process next item
                }

                let success = false;
                try {
                    if (requestData.type === "setConversationCategory") {
                        const req = requestData as SetConversationCategoryRequest;
                        success = await libSdk.setConversationCategory(req.convId, req.categoryId);
                    } else if (requestData.type === "toggleUserCategorySubscription") {
                        const req = requestData as ToggleUserCategorySubscriptionRequest;
                        success = await libSdk.toggleUserCategorySubscription(req.categoryId, req.state);
                    } else {
                        console.error("Unknown background request type, removing from queue:", requestData);
                        await this.db.backgroundQueue.delete(nextRequestRecord.id); // Remove unknown type
                        continue; // Process next item
                    }
                } catch (sdkError) { // This catch is for unexpected errors in libSdk calls, not for false returns
                    console.error("Unexpected error during SDK call in background processing:", sdkError, requestData);
                    success = false; // Ensure it's marked as failed for retry
                }

                if (success) {
                    await this.db.backgroundQueue.delete(nextRequestRecord.id);
                } else {
                    // SDK call returned false (meaning its internal retries failed) or an unexpected error occurred
                    console.warn("Background request failed or SDK returned false, will retry processing queue later:", requestData);
                    // The item remains in the queue. We'll pause before trying to process the queue again.
                    await libMisc.wait(RETRY_DELAY_MS);
                    // After the delay, the loop will re-fetch the oldest item. If this one is still the oldest and failing,
                    // it will be retried. If new items were added, they'd be processed if older.
                }
            }
        } catch (error) {
            console.error("Error in BackgroundQueueProcessor outer process loop:", error);
        } finally {
            this.isProcessing = false;
        }
    }
}