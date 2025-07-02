import { Capacitor } from "@capacitor/core";
import { ActionPerformed, PushNotifications, PushNotificationSchema } from '@capacitor/push-notifications';
import { FCM } from "@capacitor-community/fcm";
import { WHMessagingDB } from "../lib/db";
import { libMisc } from "../lib/misc";
import { serviceSync } from "./sync.service";
import { isMessageRecord } from "../lib/validations/message-record.validation";

const RETRY_DELAY_MS = 5000; // 5 seconds

type QueueMap = {
    [topic: string]: boolean;
}

interface PendingRequestDetail {
    targetState: boolean;
    queueItemId: string;
}

export class FirebaseSubscriptionService {
    private db: WHMessagingDB;
    private processingQueueMap: QueueMap = {};
    private isProcessing = false;
    private permissionsAlreadyRequested = false;

    constructor(db: WHMessagingDB) {
        this.db = db;
    }

    async requestPermissions() {
        if (this.permissionsAlreadyRequested) {
            return;
        }
        this.permissionsAlreadyRequested = true;
        PushNotifications.addListener('registration', (data) => {
            console.log("registration", data);
        });
        PushNotifications.addListener(
            'pushNotificationReceived',
            (notification: PushNotificationSchema) => {
                console.log('notification ' + JSON.stringify(notification));
            }
        );
        PushNotifications.addListener(
            'pushNotificationActionPerformed',
            async (action: ActionPerformed) => {
                const messageRecord = libMisc.safeJsonParse(action.notification.data?.message || "{}");
                console.log("received message before validate", messageRecord);
                if (action.actionId === "tap" && isMessageRecord(messageRecord)) {
                    console.log("received message validated", messageRecord);
                    await serviceSync.processMessage({
                        type: "new_records",
                        action: [],
                        conv: [],
                        msg: [messageRecord],
                    });
                    serviceSync.selectConversation(messageRecord.conv_id);
                    serviceSync.closeAccountPanel();
                }
                console.log('action ' + JSON.stringify(action));
            }
        );

        await PushNotifications.requestPermissions();
        await PushNotifications.register();

        const token = await FCM.getToken();
        console.log("token", token);
    }

    /**
     * @param topic The topic to subscribe to.
     * @returns Promise<boolean> True if successful, false otherwise.
     */
    private async subscribe(topic: string): Promise<boolean> {
        try {
            await FCM.subscribeTo({ topic });
            console.log(`Subscribed to topic: ${topic}`);
            return true;
        } catch (error) {
            console.error("Failed to subscribe:", error);
            return false;
        }
    }

    /**
     * @param topic The topic to unsubscribe from.
     * @returns Promise<boolean> True if successful, false otherwise.
     */
    private async unsubscribe(topic: string): Promise<boolean> {
        try {
            await FCM.unsubscribeFrom({ topic });
            console.log(`Unsubscribed from topic: ${topic}`);
            return true;
        } catch (error) {
            console.error("Failed to subscribe:", error);
            return false;
        }
    }

    private async getStateFromDb(topic: string): Promise<boolean> {
        const record = await this.db.firebase_subscriptions.get(topic);
        return record ? record.state : false;
    }

    private async updateStateInDb(topic: string, state: boolean): Promise<void> {
        await this.db.firebase_subscriptions.put({ topic, state });
    }

    public setSubscriptionState(topic: string, requestedState: boolean) {
        if (!Capacitor.isNativePlatform()) {
            return;
        }

        (async () => {
            await this.requestPermissions();
            this.processingQueueMap[topic] = requestedState;
            this.processQueue();
        })();
    }

    private async processQueue(): Promise<void> {
        if (this.isProcessing || Object.keys(this.processingQueueMap).length === 0) {
            return;
        }

        this.isProcessing = true;
        const [currentTopic, requestedState] = Object.entries(this.processingQueueMap)[0];
        delete this.processingQueueMap[currentTopic];
        const existingState = await this.getStateFromDb(currentTopic)
        if (existingState === requestedState) {
            this.isProcessing = false;
            this.processQueue();
            return;
        }

        let success = false;
        try {
            if (requestedState) {
                success = await this.subscribe(currentTopic);
            } else {
                success = await this.unsubscribe(currentTopic);
            }
        } catch (error) {
            console.error(`FirebaseSubscriptionService: Error processing ${requestedState ? 'subscribe' : 'unsubscribe'} for ${currentTopic}`, error);
            success = false;
        }

        if (success) {
            await this.updateStateInDb(currentTopic, requestedState);
            this.isProcessing = false;
            this.processQueue();
        } else {
            if (typeof this.processingQueueMap[currentTopic] !== "boolean") {
                this.processingQueueMap[currentTopic] = requestedState;
            }
            console.warn(`FirebaseSubscriptionService: Error processing ${requestedState ? 'subscribe' : 'unsubscribe'} for ${currentTopic}, will retry`);
            setTimeout(() => {
                this.isProcessing = false;
                this.processQueue();
            }, RETRY_DELAY_MS);
        }
    }
}