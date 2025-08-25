import { atom, createStore } from "jotai";
import { libMisc } from "../lib/misc";
import { ActionDirective, ActionRecord, CreateEditUnitPopupStateAtom, LocationRecord, MessageRecord, PhotoRecord, Proxies, SyncDraftStore, SyncStore, TrailerCreationData, TrailerRecord, TrailerOptions } from "./sync.types";
import { libSdk } from "../lib/sdk";
import { UpdateStreamMessage } from "../lib/sdk.types";
import { ConversationHeader, ThreadMessage } from "../types";
import { MessagingThreadLoadOlderMessagesResponse } from "../components/App/MessagingBody/MessagingThread.types";
import FlexSearch from "flexsearch";
import { LockMechanism } from "../lib/lock-mechanism";
import { WHMessagingDB } from "../lib/db";
import { FastData } from "../lib/fast-data";
import { FastDataCategoriesMap, FastDataMessages } from "../lib/fast-data.types";
import { MinWait } from "../lib/min-wait";
import { MediaQueueProcessor } from "../lib/media-queue-processor";
import { MessagingThreadFailedActionMenuAtom } from "../components/App/MessagingBody/MessagingThreadFailedActionMenu.types";
import { MessagingThreadViewImageMediaAtom } from "../components/App/MessagingBody/MessagingThread/MessagingThreadViewImageMedia.types";
import { BackgroundQueueProcessor } from "../lib/background-queue-processor";
import { FirebaseSubscriptionService } from './firebase-subscription.service';
import uuid4 from "uuid4";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { ConfirmationModalState, ProcessingPopupState, SelectListPopupState } from "../components/commons/commons.types";

export const atomStore = createStore();
const SCROLL_FROM_BOTTOM_THRESHOLD_TO_FORCE_SCROLL_DOWN = 30;

let lastSeenSelectedConversationId = "";
let currentMessageThreadKeyCounter = 0;

interface AuthInfo {
    userId: number;
    username: string;
    securityKey: string;
    apiBaseUrl: string;
}

let authInfoInstance: AuthInfo;

let dbInstance: WHMessagingDB;

(() => {
    const params = new URLSearchParams(window.location.search);

    const rawUserId = params.get("userId");
    const username = params.get("username")?.trim() || "";
    const securityKey = params.get("securityKey") || "";
    let apiBaseUrl = params.get("apiBaseUrl") || "";

    if (!rawUserId) throw new Error("Missing query parameter: userId");
    const userId = parseInt(rawUserId, 10);
    if (isNaN(userId) || userId <= 0) throw new Error("Invalid query parameter: userId must be a positive number.");

    if (!username) throw new Error("Missing or empty query parameter: username");

    const securityKeyRegex = /^[a-f0-9]{64}$/;
    if (!securityKeyRegex.test(securityKey)) throw new Error("Invalid query parameter: securityKey must be a 64-character lowercase hexadecimal string.");

    if (!apiBaseUrl) throw new Error("Missing query parameter: apiBaseUrl");
    try {
        new URL(apiBaseUrl); // Validate URL format
        if (apiBaseUrl.endsWith('/')) {
            apiBaseUrl = apiBaseUrl.slice(0, -1);
        }
    } catch (e) {
        throw new Error("Invalid query parameter: apiBaseUrl is not a valid URL.");
    }

    authInfoInstance = { userId, username, securityKey, apiBaseUrl };

    const dbHash = libMisc.generateFixedLengthHex(authInfoInstance.apiBaseUrl, 16);
    const dbName = "WHMessagingDB_" + dbHash;
    dbInstance = new WHMessagingDB(dbName);
})();

export const getAuthInfo = (): AuthInfo => {
    if (!authInfoInstance) {
        // This should ideally not happen if the IIFE runs correctly.
        throw new Error("Authentication information not initialized.");
    }
    return authInfoInstance;
};

export type EditUnitPhotosPopupState = {
    initialState: {
        photos: PhotoRecord[];
        featured_product_image: string;
    };
    onDone: (newState: { photos: PhotoRecord[], featured_product_image: string }) => void;
} | null;

export type AddUnitMethodPopupState = { onAiDecode: () => void; onManual: () => void; } | null;

export type ImageSourceSelectionPopupState = {
    onCamera: () => void;
    onGallery: () => void;
    onCancel: () => void;
    multi: boolean;
    recommendLandscape?: boolean;
} | null;

class SyncService { // ... (rest of the class is the same until processMessage)
    flexIndex = new FlexSearch.Document<{ id: string; text: string }>({
        document: {
            id: "id",
            index: ["text"]
        },
        tokenize: "forward"
    });
    trailerFlexIndex = new FlexSearch.Document<{ id: string; text: string }>({
        document: {
            id: "id",
            index: ["text"]
        },
        tokenize: "forward"
    });
    hideSplashScreenDirective: "none" | "loading" | "app" = "none";
    hideSplashScreenQueryFlags: { loading: boolean; app: boolean } = { loading: false, app: false };
    lockMechanism = new LockMechanism();
    fastData = new FastData();
    mediaQueueProcessor: MediaQueueProcessor;
    backgroundQueueProcessor: BackgroundQueueProcessor;
    firebaseSubscriptionService: FirebaseSubscriptionService;
    private savedDomainHash?: string;
    private pendingMediaUrlResolvers: Map<string, ((url: string) => void)[]> = new Map();
    openThreadScrollFromBottom = 0;
    selectConversationTappedOnce = false;
    private onUnitSelectCallback?: (trailerId: string) => void;
    private preSelectionPanel: "messages" | "units" | "social" | "account" = "messages";
    atomAppLoaded = atom(false);
    atomLoadingMessagesProgress = atom(0);
    atomLoadingMessagesTotal = atom(0);
    atomLoadingMessagesType = atom<"text" | "media">("text");
    atomNetworkStatusOnline = atom(true);
    atomConversations = atom<ConversationHeader[]>([]);
    atomSelectedConversation = atom("");
    atomNameChangeCounter = atom(0);
    atomCurrentConversationName = atom((get) => {
        const currentSelectedConversationId = get(this.atomSelectedConversation);
        get(this.atomNameChangeCounter);
        const currentConversation = this.fastData.getConversation(currentSelectedConversationId);
        const { first_name, last_name } = currentConversation || { first_name: "(no name)", last_name: "" };
        return `${first_name} ${last_name}`.trim();
    });
    atomMessageThreadKeyCounter = atom(1);
    atomMessageThreadScrollToBottomCounter = atom(0);
    atomMessagesTopIndexMap = atom<{ [conv_id: string]: number }>({});
    atomMessagesReachedTopMap = atom<{ [conv_id: string]: boolean }>({});
    atomCanFetchMoreMessages = atom((get) => {
        const selectedConversationId = get(this.atomSelectedConversation);
        const messagesReachedTopMap = get(this.atomMessagesReachedTopMap);
        return !messagesReachedTopMap[selectedConversationId];
    });
    atomAllMessages = atom<FastDataMessages>({});
    atomMessages = atom((get) => {
        const selectedConversationId = get(this.atomSelectedConversation);
        const allMessages = get(this.atomAllMessages);
        const convMessages = allMessages[selectedConversationId] || [];
        const threadMessages: ThreadMessage[] = [];
        for (const { direction, text, timestamp, media, local_id } of convMessages) {
            const failed = this.fastData.getFailedMessageStatus(local_id);
            const sending = this.fastData.getSendingMessageStatus(local_id);

            const ret: ThreadMessage = {
                local_id,
                direction,
                message: media ? "" : text,
                timestamp,
                ...(failed ? { failed } : {}),
                ...(sending ? { sending } : {}),
                ...(media ? { media } : {}),
                ...(media ? { mediaBlobUrl: this.fastData.getMediaBlobUrl(media) } : {}),
            };
            threadMessages.push(ret);
        }
        return threadMessages;
    });
    atomSearchFilter = atom("");
    atomVisibleConversationAndMessageMap = atom((get) => {
        const searchFilter = get(this.atomSearchFilter).trim();
        const conversations = get(this.atomConversations);
        const ret: {
            conversations: { [id: string]: boolean };
            messages: { [id: string]: boolean };
        } = { conversations: {}, messages: {} };
        if (searchFilter !== "") {
            const searchResult = this.flexIndex.search(searchFilter);
            for (const { result } of searchResult) {
                for (const resultId of result as string[]) {
                    if (resultId.startsWith("msg:")) {
                        const messageId = resultId.substring(4);
                        ret.messages[messageId] = true;
                        const conv_id = this.fastData.getConversationIdFromMessage(messageId);
                        if (typeof conv_id === "string") {
                            ret.conversations[parseInt(conv_id)] = true;
                        }
                    }
                    else if (resultId.startsWith("conv:")) {
                        const convId = parseInt(resultId.substring(5));
                        ret.conversations[convId] = true;
                    }
                }
            }
        }
        else {
            for (const { id } of conversations) {
                ret.conversations[id] = true;
            }
        }
        return ret;
    });
    atomSearchShortcutCounter = atom(0);
    atomMessagingThreadFailedActionMenu = atom<MessagingThreadFailedActionMenuAtom>({});
    atomMessagingThreadViewImageMedia = atom<MessagingThreadViewImageMediaAtom>({ open: false });
    atomMobileThreadOpen = atom(false);
    atomCurrentConversationCategoryCounter = atom(0);
    atomCurrentConversationCategory = atom((get) => {
        const selectedConversationId = get(this.atomSelectedConversation);
        get(this.atomCurrentConversationCategoryCounter);
        return this.getConversationCategory(selectedConversationId);
    })
    atomCategories = atom<FastDataCategoriesMap>({});
    atomUserCategories = atom<{ [categoryId: string]: boolean }>({});
    atomSideBarOpen = atom(false);
    atomOpenedPanel = atom<"messages" | "units" | "social" | "account">("messages");
    atomTrailers = atom<TrailerRecord[]>([]);
    atomLocations = atom<LocationRecord[]>([]);
    atomUnitSelectionMode = atom(false);
    atomUnitSearchActive = atom(false);
    atomUnitSearchFilter = atom("");
    atomViewUnitPopupId = atom("");
    atomViewUnitImagesPopupId = atom("");
    atomTrailerOptions = atom<TrailerOptions>({ status: {}, trailer_make: {}, trailer_type: {} });
    atomProxies = atom<Proxies>({});
    atomCreateEditUnitPopupState = atom<CreateEditUnitPopupStateAtom>(null);
    atomEditUnitPhotosPopupState = atom<EditUnitPhotosPopupState>(null);
    atomSelectListPopupState = atom<SelectListPopupState | null>(null);
    atomConfirmationModalState = atom<ConfirmationModalState | null>(null);
    atomProcessingPopupState = atom<ProcessingPopupState<any> | null>(null);
    atomAddUnitMethodPopupState = atom<AddUnitMethodPopupState | null>(null);
    atomImageSourceSelectionPopupState = atom<ImageSourceSelectionPopupState | null>(null);

    constructor(public db: WHMessagingDB) {
        this.mediaQueueProcessor = new MediaQueueProcessor();
        this.backgroundQueueProcessor = new BackgroundQueueProcessor(this.db);
        this.firebaseSubscriptionService = new FirebaseSubscriptionService(this.db);
        (async () => {
            // await this.db.reset();

            await this.loadIndexFromDb();
            await this.loadTrailerIndexFromDb();
            await this.start();
        })();
    }

    hideSplashScreen() {
        if (Capacitor.isNativePlatform()) {
            SplashScreen.hide();
        }
        else {
            console.log("not native platform");
        }
    }

    splashScreenQueryLoading() {
        if (this.hideSplashScreenDirective === "loading") {
            this.hideSplashScreen();
        }
        else if (this.hideSplashScreenDirective === "none") {
            this.hideSplashScreenQueryFlags.loading = true;
        }
    }

    splashScreenQueryApp() {
        if (this.hideSplashScreenDirective === "app") {
            this.hideSplashScreen();
        }
        else if (this.hideSplashScreenDirective === "none") {
            this.hideSplashScreenQueryFlags.app = true;
        }
    }

    splashScreenDeclareDirective(directive: typeof this.hideSplashScreenDirective) {
        if (directive === "app") {
            if (this.hideSplashScreenQueryFlags.app) {
                this.hideSplashScreen();
            }
            else {
                this.hideSplashScreenDirective = "app";
            }
        }
        else if (directive === "loading") {
            if (this.hideSplashScreenQueryFlags.loading) {
                this.hideSplashScreen();
            }
            else {
                this.hideSplashScreenDirective = "loading";
            }
        }
    }

    getDeviceId() {
        return this.fastData.getDeviceId();
    }

    getCategories() {
        return this.fastData.getCategories();
    }

    openMobileThread() {
        if (!this.selectConversationTappedOnce) {
            return;
        }
        atomStore.set(this.atomMobileThreadOpen, true);
    }

    closeMobileThread() {
        atomStore.set(this.atomMobileThreadOpen, false);
    }

    async loadIndexFromDb() {
        this.flexIndex.clear();
        for (const { key, data } of await this.db.flexMeta.toArray()) {
            this.flexIndex.import(key, data);
        }
    }

    async loadTrailerIndexFromDb() {
        this.trailerFlexIndex.clear();
        for (const { key, data } of await this.db.flex_trailers_meta.toArray()) {
            this.trailerFlexIndex.import(key, data);
        }
    }

    async saveIndexToDb() {
        await this.db.flexMeta.clear();
        const entries: { key: string, data: string }[] = [];
        this.flexIndex.export((key, data) => {
            entries.push({ key, data });
        });
        for (const { key, data } of entries) {
            await this.db.flexMeta.put({ key, data });
        }
    }

    async saveTrailerIndexToDb() {
        await this.db.flex_trailers_meta.clear();
        const entries: { key: string, data: string }[] = [];
        this.trailerFlexIndex.export((key, data) => {
            entries.push({ key, data });
        });
        for (const { key, data } of entries) {
            await this.db.flex_trailers_meta.put({ key, data });
        }
    }

    async updateDraft(text: string, mediaBlobIds: number[], attachedUnitId?: string) {
        const conv_id = atomStore.get(this.atomSelectedConversation);
        const currentConversation = this.fastData.getConversation(conv_id);
        if (!currentConversation) {
            console.error(`error: count not update draft, conv_id: ${conv_id} not found`);
            return;
        }
        await this.fastData.updateDraft(conv_id, text, mediaBlobIds, attachedUnitId);
    }

    getDraft(conv_id = "") {
        if (conv_id === "") {
            conv_id = atomStore.get(this.atomSelectedConversation);
        }
        return this.fastData.getDraft(conv_id) || { text: "", mediaBlobIds: [], attachedUnitId: "" };
    }

    getDraftMediaBlob(id: number) {
        return this.fastData.getDraftMediaBlob(id);
    }

    async removeDraftMediaBlob(id: number) {
        await this.fastData.removeDraftMediaBlob(id);
    }

    async addDraftMediaBlob(blob: Blob, ext: string) {
        return await this.fastData.addDraftMediaBlob(blob, ext);
    }

    async loadOlderMessages(): Promise<MessagingThreadLoadOlderMessagesResponse> {
        const selectedConversationId = atomStore.get(this.atomSelectedConversation);
        const wasExpanded = await this.fastData.reloadMessages(selectedConversationId, true);
        if (wasExpanded) {
            return {
                type: "new_messages",
                onReady: () => {
                    this.updateAllMessagesAtom();
                }
            };
        }
        else {
            const messagesReachedTopMap = atomStore.get(this.atomMessagesReachedTopMap);
            messagesReachedTopMap[selectedConversationId] = true;
            atomStore.set(this.atomMessagesReachedTopMap, { ...messagesReachedTopMap });
            return {
                type: "no_messages",
            };
        }
    }

    async alertMediaUrlIsReady(url: string) {
        const updatedConvIds: { [conv_id: string]: boolean } = {};
        let newMessageAddedToOpenWindow = false;
        const currentSelectedConversationId = atomStore.get(this.atomSelectedConversation);
        for (const { id, message } of await this.db.pendingMediaMessages.where("url").equals(url).toArray()) {
            await this.db.pendingMediaMessages.delete(id!);
            await this.db.messages.add(message);
            updatedConvIds[message.conv_id] = true;
            if (message.conv_id === currentSelectedConversationId) {
                newMessageAddedToOpenWindow = true;
            }
        }

        const blobUrl = await this.fastData.addMediaBlobUrlFromDb(url);
        if (blobUrl) {
            const resolvers = this.pendingMediaUrlResolvers.get(url);
            if (resolvers) {
                resolvers.forEach(resolve => resolve(blobUrl));
                this.pendingMediaUrlResolvers.delete(url);
            }
        }

        await this.saveIndexToDb();
        for (const conv_id of Object.keys(updatedConvIds)) {
            await this.fastData.reloadMessages(conv_id);
        }
        await this.fastData.reloadConversations();
        this.updateAllMessagesAtom();
        this.updateConversationsAtom(newMessageAddedToOpenWindow);
    }

    selectConversation(conv_id: string) {
        this.selectConversationTappedOnce = true;
        const currentConversation = atomStore.get(this.atomSelectedConversation);
        if (conv_id !== currentConversation) {
            if (this.fastData.getConversation(conv_id)) {
                atomStore.set(this.atomSelectedConversation, conv_id);
                atomStore.set(this.atomMessageThreadKeyCounter, (x) => x + 1);
                this.closeOverlays();
            }
        }
        else if (libMisc.isMobileApp()) {
            atomStore.set(this.atomMessageThreadKeyCounter, (x) => x + 1);
            this.closeOverlays();
        }
    }

    public getFeaturedImageUrl(trailer: Partial<TrailerRecord>): string {
        if (!trailer || !trailer.featured_product_image || !trailer.photos) {
            return '';
        }
        const featuredPhoto = trailer.photos.find(p => p.id === trailer.featured_product_image);
        return featuredPhoto?.url ?? '';
    }

    async processMessage(message: UpdateStreamMessage, isBeforeAppLoaded = false) {
        const parseCategoryLongShort = (input: string): { longForm: string; shortForm: string } => {
            const parts = input.split("|");
            const longForm = parts[0].trim();
            const explicit = parts.length > 1 ? parts[1].trim() : "";
            if (explicit) {
                return { longForm, shortForm: explicit.toUpperCase() };
            }
            const initials = longForm
                .split(/\s+/)
                .map(word => word.charAt(0).toUpperCase())
                .join("");
            return { longForm, shortForm: initials };
        };

        await this.lockMechanism.executeLock(async () => {
            if (message.type === "first_load_progress") {
                atomStore.set(this.atomLoadingMessagesProgress, message.progress);
                atomStore.set(this.atomLoadingMessagesTotal, message.total);
            }
            else if (message.type === "network_status") {
                atomStore.set(this.atomNetworkStatusOnline, message.status === "online");
            }
            else if (message.type === "new_latest_ids") {
                await this.db.meta.put({ key: "latestConversationId", value: message.latestConversationId });
                await this.db.meta.put({ key: "latestMessageId", value: message.latestMessageId });
                await this.db.meta.put({ key: "latestActionId", value: message.latestActionId });
                await this.db.meta.put({ key: "latestTrailerId", value: message.latestTrailerId });
                await this.db.meta.put({ key: "latestLocationId", value: message.latestLocationId });
            }
            else if (message.type === "new_records") {
                let shouldReloadConversations = false;
                for (const convItem of message.conv) {
                    await this.db.conversations.put(convItem);
                    shouldReloadConversations = true;
                    const { first_name, last_name } = convItem;
                    this.flexIndex.add({
                        id: `conv:${convItem.id}`,
                        text: `${first_name} ${last_name}`,
                    });
                }

                for (const trailerItem of message.trailer) {
                    await this.db.trailers.put(trailerItem);
                    this.trailerFlexIndex.add({
                        id: `trailer:${trailerItem.id}`,
                        text: `${trailerItem.title} ${trailerItem.content}`,
                    });

                    const photoUrls = new Set<string>();
                    const featuredUrl = this.getFeaturedImageUrl(trailerItem);
                    if (featuredUrl) {
                        photoUrls.add(featuredUrl);
                    }
                    trailerItem.photos.forEach(photo => photoUrls.add(photo.url));

                    photoUrls.forEach(url => {
                        this.mediaQueueProcessor.queue(url);
                    });
                }
                for (const locationItem of message.location) {
                    console.log("// LOCATIONS-DEBUG: Putting location into DB", locationItem);
                    await this.db.locations.put(locationItem);
                }

                let newMessageAddedToOpenWindow = false;
                const currentSelectedConversationId = atomStore.get(this.atomSelectedConversation);
                const updatedConvIds: { [conv_id: string]: boolean } = {};
                let ignoreThreshold = false;
                const messagesToAdd: MessageRecord[] = [];
                for (const _msgItem of message.msg) {
                    const msgItem = { ..._msgItem };
                    if (msgItem.media) {
                        const localMessage = await this.db.messages.where("local_id").equals(msgItem.local_id).first();
                        if (localMessage && localMessage.media) {
                            msgItem.media = localMessage.media;
                        }
                    }
                    if (msgItem.media && !await this.db.mediaBlobs.get(msgItem.media)) {
                        const url = msgItem.media;
                        await this.db.pendingMediaMessages.put({
                            url,
                            message: msgItem,
                        });
                        this.mediaQueueProcessor.queue(url);
                    }
                    else {
                        updatedConvIds[msgItem.conv_id] = true;
                        let tmpMessage: MessageRecord | undefined;
                        if (await this.db.messages.where("local_id").equals(msgItem.local_id).count() === 0) {
                            if (msgItem.conv_id === currentSelectedConversationId) {
                                newMessageAddedToOpenWindow = true;
                            }
                            messagesToAdd.push(msgItem);
                            if (msgItem.text && msgItem.text.trim() !== "") {
                                this.flexIndex.add({
                                    id: `msg:${msgItem.local_id}`,
                                    text: msgItem.text,
                                });
                            }
                        }
                    }
                }
                let nowCounter = Date.now();
                messagesToAdd.map(x => ({ ...x, timestamp: nowCounter++ }));
                await this.db.messages.bulkAdd(messagesToAdd);
                for (const action of message.action) {
                    await this.db.pendingActions.put(action);
                }

                if (message.categories && typeof message.category_list_hash === 'string') {
                    const categoriesLongShort = Object.fromEntries(Object.entries(message.categories).map(([k, v]) => [k, parseCategoryLongShort(v)]));
                    await this.db.meta.put({ key: "categories", value: categoriesLongShort });
                    await this.db.meta.put({ key: "categoryListHash", value: message.category_list_hash });
                    await this.fastData.reloadCategories();
                    this.updateCategoriesAtom();
                }

                if (message.trailer_options && typeof message.trailer_options_hash === 'string') {
                    await this.db.meta.put({ key: "trailerOptions", value: message.trailer_options });
                    await this.db.meta.put({ key: "trailerOptionsHash", value: message.trailer_options_hash });
                    await this.fastData.reloadTrailerOptions();
                    this.updateTrailerOptionsAtom();
                }

                if (message.proxies && typeof message.proxies_list_hash === 'string') {
                    await this.db.meta.put({ key: "proxies", value: message.proxies });
                    await this.db.meta.put({ key: "proxiesListHash", value: message.proxies_list_hash });
                    await this.fastData.reloadProxies();
                    this.updateProxiesAtom();
                }

                const leftOverActions: ActionRecord[] = [];
                let shouldUpdateNameChangeCounter = false;
                let shouldUpdateUserCategoriesAtom = false;
                const myDeviceId = this.getDeviceId();
                for (const action of await this.db.pendingActions.orderBy("timestamp").toArray()) {
                    const actionDirective = libMisc.safeJsonParse<ActionDirective>(action.actionJson);
                    if (actionDirective?.type === "name_change") {
                        const { conv_id, first_name, last_name } = actionDirective;
                        const result = await this.db.conversations.update(conv_id, {
                            first_name,
                            last_name,
                        });
                        if (result > 0) {
                            shouldReloadConversations = true;
                            shouldUpdateNameChangeCounter = true;
                        }
                        else {
                            leftOverActions.push(action);
                        }
                    }
                    else if (actionDirective?.type === "message_status" && action.device_id === myDeviceId) {
                        let { local_id = "0", status } = actionDirective;
                        const message = await this.db.messages.where("local_id").equals(local_id).first();
                        if (message) {
                            await this.fastData.setSendingMessageStatus(message.local_id, false);
                            await this.fastData.setFailedMessageStatus(message.local_id, (status === "failed"));
                        }
                        else {
                            leftOverActions.push(action);
                        }
                    }
                    else if (actionDirective?.type === "conv_category_set" && action.device_id !== myDeviceId) {
                        const { conv_id, category_id } = actionDirective;
                        await this.fastData.setConversationCategory(conv_id, category_id || "", () => {
                            atomStore.set(serviceSync.atomCurrentConversationCategoryCounter, x => x + 1);
                        });
                    }
                    else if (actionDirective?.type === "user_category_subscription_toggled" && action.device_id !== myDeviceId) {
                        const { user_id, category_id, state } = actionDirective;
                        await this.fastData.toggleUserCategorySubscription(user_id, category_id, state, () => {
                            shouldUpdateUserCategoriesAtom = true;
                        });
                    }
                    else if (actionDirective?.type === "trailer_update") {
                        console.log("trailer_update", actionDirective);
                        const { trailer_id, delta } = actionDirective;
                        const existingTrailer = await this.db.trailers.get(trailer_id);
                        if (existingTrailer) {
                            const updatedTrailer = { ...existingTrailer, ...delta };
                            await this.db.trailers.put(updatedTrailer);
                        }
                    }
                }
                await this.db.pendingActions.clear();
                const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
                for (const action of leftOverActions) {
                    if (action.timestamp > twentyFourHoursAgo) {
                        await this.db.pendingActions.put(action);
                    }
                }
                await this.saveIndexToDb();
                await this.saveTrailerIndexToDb();

                for (const conv_id of Object.keys(updatedConvIds)) {
                    await this.fastData.reloadMessages(conv_id);
                }
                this.updateAllMessagesAtom();
                if (shouldReloadConversations) {
                    await this.fastData.reloadConversations();
                }
                await this.fastData.reloadTrailers();
                console.log("// LOCATIONS-DEBUG: Calling fastData.reloadLocations() after processing new records");
                await this.fastData.reloadLocations();
                this.updateTrailersAtom();
                this.updateLocationsAtom();
                if (shouldUpdateNameChangeCounter) {
                    atomStore.set(this.atomNameChangeCounter, x => x + 1);
                }
                this.updateConversationsAtom(newMessageAddedToOpenWindow);
                if (shouldUpdateUserCategoriesAtom) {
                    const skipFirebaseSync = isBeforeAppLoaded;
                    this.updateUserCategoriesAtom(skipFirebaseSync);
                }
            }
        });
    }

    private async start() {
        const minWait = new MinWait(500);
        await this.fastData.initialLoad();
        this.updateAllMessagesAtom();
        this.updateTrailerOptionsAtom();
        this.updateProxiesAtom();
        if (!await this.db.meta.get("latestConversationId")) {
            this.splashScreenDeclareDirective("loading");
            await this.db.meta.put({ key: "latestConversationId", value: "0" });
            await this.db.meta.put({ key: "latestMessageId", value: "0" });
            await this.db.meta.put({ key: "latestActionId", value: "0" });
            await this.db.meta.put({ key: "latestTrailerId", value: "0" });
            await this.db.meta.put({ key: "latestLocationId", value: "0" });
            await this.db.meta.put({ key: "categories", value: {} });
            await this.db.meta.put({ key: "categoryListHash", value: "" });
            await this.db.meta.put({ key: "trailerOptions", value: {} });
            await this.db.meta.put({ key: "trailerOptionsHash", value: "" });
            await this.db.meta.put({ key: "proxies", value: {} });
            await this.db.meta.put({ key: "proxiesListHash", value: "" });
            const uuid = uuid4();
            const deviceId = await libMisc.sha256(uuid, 16);
            await this.db.meta.put({ key: "deviceId", value: deviceId });
            await this.fastData.reloadDeviceId();
            for await (const message of libSdk.update("0", "0", "0", "0", "0", "", "", "", true)) {
                await this.processMessage(message, true);
            }
            for await (const { progress, total } of this.mediaQueueProcessor.waitForQueueToClear()) {
                atomStore.set(this.atomLoadingMessagesType, "media");
                atomStore.set(this.atomLoadingMessagesProgress, progress);
                atomStore.set(this.atomLoadingMessagesTotal, total);
            }
        }
        else {
            this.splashScreenDeclareDirective("app");
            this.updateConversationsAtom();
        }
        this.updateCategoriesAtom();
        this.updateUserCategoriesAtom();
        this.updateTrailersAtom();
        this.updateLocationsAtom();
        await minWait.wait();
        this.mediaQueueProcessor.process();
        this.backgroundQueueProcessor.process(); // Start background queue processing
        atomStore.set(this.atomSelectedConversation, atomStore.get(this.atomConversations)[0]?.id || "");
        atomStore.set(this.atomAppLoaded, true);
        const latestConversationId: string = (await this.db.meta.get("latestConversationId"))?.value || "0";
        const latestMessageId: string = (await this.db.meta.get("latestMessageId"))?.value || "0";
        const latestActionId: string = (await this.db.meta.get("latestActionId"))?.value || "0";
        const latestTrailerId: string = (await this.db.meta.get("latestTrailerId"))?.value || "0";
        const latestLocationId: string = (await this.db.meta.get("latestLocationId"))?.value || "0";
        const categoryListHash: string = (await this.db.meta.get("categoryListHash"))?.value || "";
        const trailerOptionsHash: string = (await this.db.meta.get("trailerOptionsHash"))?.value || "";
        const proxiesListHash: string = (await this.db.meta.get("proxiesListHash"))?.value || "";
        for await (const message of libSdk.update(latestConversationId, latestMessageId, latestActionId, latestTrailerId, latestLocationId, categoryListHash, trailerOptionsHash, proxiesListHash)) {
            await this.processMessage(message);
        }
    }

    updateAllMessagesAtom() {
        atomStore.set(this.atomAllMessages, { ...this.fastData.getMessages() });
    }

    private updateConversationsAtom(newMessageAddedToOpenWindow = false) {
        const currentSelectedConversation = atomStore.get(this.atomSelectedConversation);
        const conversationHeaders: ConversationHeader[] = [];
        const conversations = this.fastData.getConversations();
        const allMessages = this.fastData.getMessages();
        for (const { id, first_name, last_name } of Object.values(conversations)) {
            const convMessages = allMessages[id] || [];
            const lastMessage = (convMessages.length > 0) ? convMessages[convMessages.length - 1] : null;
            const item: ConversationHeader = {
                id,
                name: `${first_name} ${last_name}`.trim(),
                lastMessage: lastMessage?.text || "",
                timestamp: lastMessage?.timestamp || 0,
            };
            conversationHeaders.push(item);
        }
        conversationHeaders.sort((a, b) => b.timestamp - a.timestamp);
        atomStore.set(this.atomConversations, conversationHeaders);
        const currentConversation = this.fastData.getConversation(currentSelectedConversation);
        if (!currentConversation) {
            atomStore.set(this.atomSelectedConversation, conversationHeaders[0]?.id || "");
        }
        if (newMessageAddedToOpenWindow && this.openThreadScrollFromBottom <= SCROLL_FROM_BOTTOM_THRESHOLD_TO_FORCE_SCROLL_DOWN) {
            atomStore.set(this.atomMessageThreadScrollToBottomCounter, (x) => x + 1);
        }
    }

    private updateTrailersAtom() {
        const trailersArray = Object.values(this.fastData.getTrailers()).filter(x => x.post_status === "publish");
        trailersArray.sort((a, b) => b.timestamp - a.timestamp);
        atomStore.set(this.atomTrailers, trailersArray);
    }

    private updateLocationsAtom() {
        const locationsArray = Object.values(this.fastData.getLocations());
        locationsArray.sort((a, b) => a.title.localeCompare(b.title));
        atomStore.set(this.atomLocations, locationsArray);
    }

    private updateTrailerOptionsAtom() {
        atomStore.set(this.atomTrailerOptions, this.fastData.getTrailerOptions());
    }

    private updateProxiesAtom() {
        atomStore.set(this.atomProxies, this.fastData.getProxies());
    }

    public trackOpenThreadScrollFromBottom(scrollFromBottom: number) {
        this.openThreadScrollFromBottom = scrollFromBottom;
    }

    public async deleteMessage(localId: string) {
        const message = await this.db.messages.where("local_id").equals(localId).first();
        if (!message) {
            console.error(`error: cannot delete message with id ${localId}, message does not exist`);
            return;
        }
        await this.db.messages.delete(message.local_counter!);
        await this.fastData.setFailedMessageStatus(localId, false);
        await this.fastData.setSendingMessageStatus(localId, false);
        this.flexIndex.remove(`msg:${localId}`)
        await this.saveIndexToDb();

        await this.fastData.reloadMessages(message.conv_id);
        this.updateAllMessagesAtom();
        this.updateConversationsAtom();
    }

    closeOverlays() {
        atomStore.set(this.atomMessagingThreadFailedActionMenu, {});
        atomStore.set(this.atomMessagingThreadViewImageMedia, x => ({ ...x, open: false }));
    }

    public async sendMessage(payload: string | { blob: Blob, ext: string }, existingId = "") {
        this.closeOverlays();
        const conv_id = atomStore.get(this.atomSelectedConversation);
        if (typeof payload === "string" && payload.trim() === "") {
            console.error(`error: text is empty, could not send message`);
            return;
        }
        const conversation = this.fastData.getConversation(conv_id);
        if (!conversation) {
            console.error(`error: conversation with id: ${conv_id} not found, could not send message`);
            return;
        }
        let localId = "";
        let delayedPersistFailed: () => Promise<void>;
        let delayedPersistSending: () => Promise<void>;
        let mustScrollToBottom = false;
        if (existingId !== "") {
            delayedPersistFailed = await this.fastData.setFailedMessageStatus(existingId, false, true);
            delayedPersistSending = await this.fastData.setSendingMessageStatus(existingId, true, true);
            localId = existingId;
        }
        else {
            localId = libMisc.generateRandomString(16);
            let media = "";
            if (typeof payload !== "string") {
                media = `${libMisc.generateRandomString()}.${payload.ext}`;
                const aspectRatio = await libMisc.getImageAspectRatio(payload.blob);
                await this.db.mediaBlobs.put({
                    blob: payload.blob,
                    type: "image",
                    url: media,
                    aspectRatio
                });
            }
            const newMessage: MessageRecord = {
                id: localId,
                conv_id,
                direction: "to",
                text: (typeof payload === "string") ? payload.trim() : "",
                ...((media !== "") ? { media } : {}),
                timestamp: Date.now(),
                local_id: localId,
            };
            await this.db.messages.add(newMessage);
            await this.fastData.setFailedMessageStatus(localId, true);
            delayedPersistFailed = await this.fastData.setFailedMessageStatus(localId, false, true);
            delayedPersistSending = await this.fastData.setSendingMessageStatus(localId, true, true);
            if (typeof payload === "string") {
                this.flexIndex.add({
                    id: `msg:${localId}`,
                    text: payload.trim(),
                });
            }
            await this.saveIndexToDb();
            await this.fastData.reloadMessages(conv_id);
            mustScrollToBottom = true;
        }
        this.updateAllMessagesAtom();
        this.updateConversationsAtom();
        if (mustScrollToBottom) {
            setTimeout(() => {
                atomStore.set(this.atomMessageThreadScrollToBottomCounter, (x) => x + 1);
            }, 100);
        }
        this.lockMechanism.executeLock(async () => {
            const result = await libSdk.send(conv_id, (typeof payload === "string") ? payload.trim() : "", localId, (typeof payload !== "string") ? payload : undefined);
            if (result) {
                await delayedPersistFailed?.();
                await delayedPersistSending?.();
                console.log("persisted");
            }
            else {
                await this.fastData.setFailedMessageStatus(localId, true);
                await this.fastData.setSendingMessageStatus(localId, false);
                this.updateAllMessagesAtom();
                this.updateConversationsAtom();
            }
        }).then(() => { }); // deliberately not awaiting.
    }

    public async createTrailer(trailerData: TrailerCreationData): Promise<string | null> {
        const result = await libSdk.createTrailer(trailerData);
        if (!result) {
            return null;
        }

        const newTrailerRecord: TrailerRecord = {
            ...trailerData,
            id: String(result.trailer_id),
            timestamp: Date.now(),
        };

        await this.db.trailers.put(newTrailerRecord);

        this.trailerFlexIndex.add({
            id: `trailer:${newTrailerRecord.id}`,
            text: `${newTrailerRecord.title} ${newTrailerRecord.content}`,
        });

        await this.fastData.reloadTrailers();
        this.updateTrailersAtom();

        return newTrailerRecord.id;
    }

    public async updateTrailer(trailerId: string, delta: Partial<TrailerRecord>): Promise<boolean> {
        const success = await libSdk.updateTrailer(trailerId, delta);
        if (!success) {
            return false;
        }

        const existingTrailer = await this.db.trailers.get(trailerId);
        if (!existingTrailer) {
            return false;
        }

        const updatedTrailer = { ...existingTrailer, ...delta };
        await this.db.trailers.put(updatedTrailer);

        this.trailerFlexIndex.update({
            id: `trailer:${updatedTrailer.id}`,
            text: `${updatedTrailer.title} ${updatedTrailer.content}`,
        });

        await this.fastData.reloadTrailers();
        this.updateTrailersAtom();

        return true;
    }

    public async deleteTrailer(trailerId: string): Promise<boolean> {
        return await this.updateTrailer(trailerId, { post_status: 'trash' });
    }

    public getBlobUrlForRelativeUrl(relativeUrl: string): Promise<string> {
        this.mediaQueueProcessor.queue(relativeUrl);

        const mediaBlobUrl = this.fastData.getMediaBlobUrl(relativeUrl);
        if (mediaBlobUrl) {
            return Promise.resolve(mediaBlobUrl.blobUrl);
        }

        return new Promise((resolve) => {
            const resolvers = this.pendingMediaUrlResolvers.get(relativeUrl) || [];
            resolvers.push(resolve);
            this.pendingMediaUrlResolvers.set(relativeUrl, resolvers);
        });
    }

    public getConversationCategory(conv_id: string): string {
        return this.fastData.getConversationCategory(conv_id);
    }

    public getUserCategorySubscriptions(user_id: string): string[] {
        return this.fastData.getUserCategorySubscriptions(user_id);
    }

    public async queueSetConversationCategory(convId: string, categoryId: string): Promise<void> {
        await this.fastData.setConversationCategory(convId, categoryId);
        await this.backgroundQueueProcessor.queue({
            type: "setConversationCategory",
            convId,
            categoryId,
        });
    }

    public async queueToggleUserCategorySubscription(categoryId: string, state: "ON" | "OFF"): Promise<void> {
        const userId = String(getAuthInfo().userId);
        await this.fastData.toggleUserCategorySubscription(userId, categoryId, state, () => {
            this.updateUserCategoriesAtom();
        });
        await this.backgroundQueueProcessor.queue({
            type: "toggleUserCategorySubscription",
            categoryId,
            state,
        });
    }

    getCurrentConversationId() {
        return atomStore.get(this.atomSelectedConversation);
    }

    openAccountPanel() {
        atomStore.set(this.atomOpenedPanel, "account");
    }

    openSideBar() {
        atomStore.set(this.atomSideBarOpen, true);
    }

    closeSideBar() {
        atomStore.set(this.atomSideBarOpen, false);
    }

    public clearUnitsPanelSearch() {
        atomStore.set(this.atomUnitSearchActive, false);
        atomStore.set(this.atomUnitSearchFilter, "");
    }

    public openUnitSelectionPanel(onSelect: (trailerId: string) => void) {
        this.closeSideBar();
        this.preSelectionPanel = atomStore.get(this.atomOpenedPanel);
        this.onUnitSelectCallback = onSelect;
        this.clearUnitsPanelSearch();
        atomStore.set(this.atomOpenedPanel, "units");
        atomStore.set(this.atomUnitSelectionMode, true);
    }

    public closeUnitSelectionPanel(trailerId?: string) {
        if (trailerId && this.onUnitSelectCallback) {
            this.onUnitSelectCallback(trailerId);
        }
        this.onUnitSelectCallback = undefined;
        atomStore.set(this.atomUnitSelectionMode, false);
        atomStore.set(this.atomOpenedPanel, this.preSelectionPanel);
    }

    public showProcessingPopup<T>(state: ProcessingPopupState<T>) {
        atomStore.set(this.atomProcessingPopupState, state);
    }

    public showAddUnitMethodPopup(onAiDecode: () => void, onManual: () => void) {
        atomStore.set(this.atomAddUnitMethodPopupState, { onAiDecode, onManual });
    }

    public showImageSourceSelectionPopup(onCamera: () => void, onGallery: () => void, multi: boolean, onCancel: () => void, recommendLandscape = false) {
        atomStore.set(this.atomImageSourceSelectionPopupState, { onCamera, onGallery, multi, onCancel, recommendLandscape });
    }

    closeAllPanels() {
        atomStore.set(this.atomOpenedPanel, "messages");
    }

    updateCategoriesAtom() {
        atomStore.set(this.atomCategories, this.getCategories());
    }

    async getDomainHash() {
        if (this.savedDomainHash) {
            return this.savedDomainHash;
        }
        return this.savedDomainHash = await libMisc.sha256(libMisc.extractHostname(getAuthInfo().apiBaseUrl)!, 16);
    }

    async generateFirebaseTopic(categoryId: string) {
        return `${await this.getDomainHash()}-${categoryId}`;
    }

    updateUserCategoriesAtom(skipFirebaseSync = false) {
        const userId = String(getAuthInfo().userId);
        const categoriesMap = Object.fromEntries(this.getUserCategorySubscriptions(userId).map(x => [x, true]));
        const isAllChecked = !!categoriesMap["all"];
        atomStore.set(this.atomUserCategories, categoriesMap);
        if (!skipFirebaseSync) {
            (async () => {
                for (const categoryId of Object.keys(this.getCategories())) {
                    const state = ((categoryId !== "all") && isAllChecked) ? false : !!categoriesMap[categoryId];
                    const topic = await this.generateFirebaseTopic(categoryId);
                    this.firebaseSubscriptionService.setSubscriptionState(topic, state);
                }
            })();
        }
    }
}

export const serviceSync = new SyncService(dbInstance);