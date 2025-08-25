import { DecodedTrailerData, UpdateResponse, UpdateStreamMessage, UpdateStreamMessageNewRecords } from "./sdk.types";
import { libMisc } from "../lib/misc"; // Added for libMisc.wait
import { getAuthInfo, serviceSync } from "../services/sync.service";
import { TrailerRecord } from "../services/sync.types";

const POLLING_INTERVAL_MS = 2000;
const INITIAL_RETRY_DELAY_MS = 5000;
const BACKOFF_RETRY_DELAY_MS = 10000;
const ERROR_THRESHOLD_FOR_OFFLINE = 3;
const MAX_SEND_RETRIES = 5; // New constant
const SEND_RETRY_DELAY_MS = 2000; // New constant
const AI_DECODER_RETRY_DELAY_MS = 2000;
const MAX_AI_DECODER_RETRIES = 5;

class LibSdk {
    public async *update(
        latestConversationId: string,
        latestMessageId: string,
        latestActionId: string,
        latestTrailerId: string,
        latestLocationId: string,
        categoryListHash: string,
        trailerOptionsHash: string,
        proxies_list_hash: string,
        firstTime = false
    ): AsyncGenerator<UpdateStreamMessage, void, undefined> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        let currentLatestConversationId = latestConversationId;
        let currentLatestMessageId = latestMessageId;
        let currentLatestActionId = latestActionId;
        let currentLatestTrailerId = latestTrailerId;
        let currentLatestLocationId = latestLocationId;
        let consecutiveErrors = 0;
        let networkStatus: "online" | "offline" = "online";

        let firstTimeFinalConvId: string | null = null;
        let firstTimeFinalMsgId: string | null = null;
        let firstTimeFinalActionId: string | null = null;
        let firstTimeFinalTrailerId: string | null = null;
        let firstTimeFinalLocationId: string | null = null;
        let firstTimeTotalRecords: number | null = null;
        let firstTimeProgressRecords = 0;
        let initialConvCount: number | null = null;
        let initialMsgCount: number | null = null;
        let initialActionCount: number | null = null;
        let initialTrailerCount: number | null = null;
        let initialLocationCount: number | null = null;

        while (true) {
            let attemptUrl = `${apiBaseUrl}/update?latest_conv_id=${currentLatestConversationId}&latest_msg_id=${currentLatestMessageId}&latest_action_id=${currentLatestActionId}&latest_trailer_id=${currentLatestTrailerId}&latest_location_id=${currentLatestLocationId}&category_list_hash=${encodeURIComponent(categoryListHash)}&trailer_options_hash=${encodeURIComponent(trailerOptionsHash)}&proxies_list_hash=${encodeURIComponent(proxies_list_hash)}`;
            if (firstTime && firstTimeFinalConvId !== null && firstTimeFinalMsgId !== null && firstTimeFinalActionId !== null && firstTimeFinalTrailerId !== null && firstTimeFinalLocationId !== null) {
                attemptUrl += `&final_conv_id=${firstTimeFinalConvId}&final_msg_id=${firstTimeFinalMsgId}&final_action_id=${firstTimeFinalActionId}&final_trailer_id=${firstTimeFinalTrailerId}&final_location_id=${firstTimeFinalLocationId}`;
            }

            try {
                const response = await fetch(attemptUrl, {
                    headers: {
                        "Authorization": `Bearer ${securityKey}`
                    }
                });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status} for URL: ${attemptUrl}`);
                }
                const data: UpdateResponse = await response.json();
                console.log("// LOCATIONS-DEBUG: Received from API", { locations: data.location });

                if (networkStatus === "offline") {
                    networkStatus = "online";
                    yield { type: "network_status", status: "online" };
                }
                consecutiveErrors = 0;


                if (data.conv.records.length > 0 || data.msg.records.length > 0 || data.action.records.length > 0 || data.trailer.records.length > 0 || data.location.records.length > 0 || (data.categories && data.category_list_hash) || (data.trailer_options && data.trailer_options_hash) || (data.proxies && data.proxies_list_hash)) {
                    const newRecordsMessage: UpdateStreamMessageNewRecords = {
                        type: "new_records",
                        conv: data.conv.records,
                        msg: data.msg.records,
                        action: data.action.records,
                        trailer: data.trailer.records,
                        location: data.location.records,
                    };
                    if (data.categories) {
                        newRecordsMessage.categories = data.categories;
                    }
                    if (data.category_list_hash) {
                        newRecordsMessage.category_list_hash = data.category_list_hash;
                    }
                    if (data.trailer_options) {
                        newRecordsMessage.trailer_options = data.trailer_options;
                    }
                    if (data.trailer_options_hash) {
                        newRecordsMessage.trailer_options_hash = data.trailer_options_hash;
                    }
                    if (data.proxies) {
                        newRecordsMessage.proxies = data.proxies;
                    }
                    if (data.proxies_list_hash) {
                        newRecordsMessage.proxies_list_hash = data.proxies_list_hash;
                    }
                    yield newRecordsMessage;
                }

                let newLatestConvId = currentLatestConversationId;
                if (data.conv.records.length > 0) {
                    newLatestConvId = data.conv.records[data.conv.records.length - 1].id;
                }
                currentLatestConversationId = newLatestConvId;

                let newLatestMsgId = currentLatestMessageId;
                if (data.msg.records.length > 0) {
                    newLatestMsgId = data.msg.records[data.msg.records.length - 1].id;
                }
                currentLatestMessageId = newLatestMsgId;

                let newLatestActionId = currentLatestActionId;
                if (data.action.records.length > 0) {
                    newLatestActionId = data.action.records[data.action.records.length - 1].id;
                }
                currentLatestActionId = newLatestActionId;

                let newLatestTrailerId = currentLatestTrailerId;
                if (data.trailer.records.length > 0) {
                    newLatestTrailerId = data.trailer.records[data.trailer.records.length - 1].id;
                }
                currentLatestTrailerId = newLatestTrailerId;

                let newLatestLocationId = currentLatestLocationId;
                if (data.location.records.length > 0) {
                    newLatestLocationId = String(data.location.records[data.location.records.length - 1].id);
                }
                currentLatestLocationId = newLatestLocationId;

                yield {
                    type: "new_latest_ids",
                    latestConversationId: currentLatestConversationId,
                    latestMessageId: currentLatestMessageId,
                    latestActionId: currentLatestActionId,
                    latestTrailerId: currentLatestTrailerId,
                    latestLocationId: currentLatestLocationId,
                };

                if (firstTime) {
                    const numFetchedThisCall = data.conv.records.length + data.msg.records.length + data.action.records.length + data.trailer.records.length + data.location.records.length;
                    firstTimeProgressRecords += numFetchedThisCall;

                    if (firstTimeTotalRecords === null) { // First successful call in firstTime mode
                        firstTimeFinalConvId = data.conv.finalId;
                        firstTimeFinalMsgId = data.msg.finalId;
                        firstTimeFinalActionId = data.action.finalId;
                        firstTimeFinalTrailerId = data.trailer.finalId;
                        firstTimeFinalLocationId = data.location.finalId;
                        initialConvCount = data.conv.count;
                        initialMsgCount = data.msg.count;
                        initialActionCount = data.action.count;
                        initialTrailerCount = data.trailer.count;
                        initialLocationCount = data.location.count;
                        firstTimeTotalRecords = initialConvCount + initialMsgCount + initialActionCount + initialTrailerCount + initialLocationCount;
                    }

                    if (firstTimeTotalRecords !== null) {
                        const isFirstSuccessfulFetchAndGotEverything =
                            (firstTimeTotalRecords === firstTimeProgressRecords) &&
                            (firstTimeTotalRecords === numFetchedThisCall);

                        if (firstTimeTotalRecords > 0 && !isFirstSuccessfulFetchAndGotEverything) {
                            yield {
                                type: "first_load_progress",
                                progress: firstTimeProgressRecords,
                                total: firstTimeTotalRecords,
                            };
                        }

                        const convDone = (initialConvCount === 0) || (firstTimeFinalConvId !== null && currentLatestConversationId >= firstTimeFinalConvId);
                        const msgDone = (initialMsgCount === 0) || (firstTimeFinalMsgId !== null && currentLatestMessageId >= firstTimeFinalMsgId);
                        const actionDone = (initialActionCount === 0) || (firstTimeFinalActionId !== null && currentLatestActionId >= firstTimeFinalActionId);
                        const trailerDone = (initialTrailerCount === 0) || (firstTimeFinalTrailerId !== null && currentLatestTrailerId >= firstTimeFinalTrailerId);
                        const locationDone = (initialLocationCount === 0) || (firstTimeFinalLocationId !== null && currentLatestLocationId >= firstTimeFinalLocationId);

                        if (convDone && msgDone && actionDone && trailerDone && locationDone) {
                            return;
                        }
                    }
                } else {
                    await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL_MS));
                }

            } catch (error) {
                console.error("Update SDK error:", error);
                consecutiveErrors++;
                if (consecutiveErrors >= ERROR_THRESHOLD_FOR_OFFLINE && networkStatus === "online") {
                    networkStatus = "offline";
                    yield { type: "network_status", status: "offline" };
                }

                const delay = consecutiveErrors >= ERROR_THRESHOLD_FOR_OFFLINE ? BACKOFF_RETRY_DELAY_MS : INITIAL_RETRY_DELAY_MS;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    public async send(
        convId: string,
        text: string,
        localId: string,
        media?: { blob: Blob; ext: string }
    ): Promise<boolean> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const deviceId = serviceSync.getDeviceId();
        // await libMisc.wait(2000);

        const baseUrl = `${apiBaseUrl}/send`;

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                let fetchUrl = baseUrl;
                let fetchOptions: RequestInit;

                if (media) {
                    // --- MEDIA CASE ---
                    // Validate extension and pick content type
                    const ext = media.ext.toLowerCase();
                    let contentType: string;
                    if (ext === "png") {
                        contentType = "image/png";
                    } else if (ext === "jpg" || ext === "jpeg") {
                        contentType = "image/jpeg";
                    } else {
                        throw new Error(`Invalid media extension: ${media.ext}`);
                    }

                    // Build query string with forced text="attachment" and media=true
                    const params = new URLSearchParams({
                        conv_id: convId,
                        text: "attachment",
                        local_id: localId,
                        media: "true",
                        device_id: deviceId,
                    });
                    fetchUrl = `${baseUrl}?${params.toString()}`;

                    fetchOptions = {
                        method: "POST",
                        headers: {
                            "Content-Type": contentType,
                            "Authorization": `Bearer ${securityKey}`
                        },
                        body: media.blob,
                    };
                } else {
                    // --- TEXT CASE (unchanged) ---
                    const payload = {
                        conv_id: convId,
                        text,
                        local_id: localId,
                        device_id: deviceId,
                    };
                    fetchOptions = {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${securityKey}`
                        },
                        body: JSON.stringify(payload),
                    };
                }

                const response = await fetch(fetchUrl, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        if (responseData.result === "success") {
                            return true;
                        } else if (responseData.result === "failed") {
                            return false;
                        } else {
                            console.error(
                                "Send SDK error: Received OK status but unexpected response content.",
                                responseData
                            );
                            return false;
                        }
                    } catch (jsonError) {
                        console.error(
                            "Send SDK error: Failed to parse JSON from OK response.",
                            jsonError
                        );
                        return false;
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                        `Send SDK error: HTTP error! status: ${response.status}, body: ${errorBody}`
                    );
                    return false;
                }
            } catch (error) {
                console.error(
                    `Send SDK connection error (attempt ${attempt + 1}/${MAX_SEND_RETRIES}):`,
                    error
                );
                if (attempt < MAX_SEND_RETRIES - 1) {
                    await libMisc.wait(SEND_RETRY_DELAY_MS);
                } else {
                    console.error("Send SDK error: All retry attempts failed.");
                }
            }
        }
        return false;
    }

    public async sendTrailerToFb(trailerId: string, fbUser: string): Promise<void> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const url = `${apiBaseUrl}/send_trailer_to_fb`;

        let finalErrorMessage = 'sendTrailerToFb failed after all retries.';

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                const payload = {
                    post_id: parseInt(trailerId),
                    fb_user: fbUser
                };
                const fetchOptions: RequestInit = {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${securityKey}`
                    },
                    body: JSON.stringify(payload),
                };

                const response = await fetch(url, fetchOptions);
                if (response.ok) {
                    const responseData = await response.json();
                    console.log("sendTrailerToFb: responseData", responseData);
                    if (responseData.result === "success") {
                        return; // Success, resolve promise
                    } else {
                        // OK status but API reports failure
                        throw new Error(responseData.message || 'API returned a failure result.');
                    }
                } else {
                    // Non-OK status
                    console.log("response.status", response.status);
                    const responseData = await response.json().catch(() => ({ message: 'Failed to parse error response.' }));
                    const errorMessage = responseData.message || `HTTP error! status: ${response.status}`;
                    if ((response.status >= 400 && response.status < 500)) {
                        attempt += MAX_SEND_RETRIES;
                    }
                    throw new Error(errorMessage);
                }
            } catch (error) {

                console.error(`sendTrailerToFb SDK error (attempt ${attempt + 1}/${MAX_SEND_RETRIES}):`, error);
                if (attempt < MAX_SEND_RETRIES - 1) {
                    await libMisc.wait(SEND_RETRY_DELAY_MS);
                } else {
                    // All retries failed, re-throw the last error
                    throw error;
                }
            }
        }
        // This part should not be reachable if the loop is correct
        throw new Error(finalErrorMessage);
    }

    public async setConversationCategory(
        convId: string,
        categoryId: string
    ): Promise<boolean> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const deviceId = serviceSync.getDeviceId();
        const url = `${apiBaseUrl}/set_conversation_category`;

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                const payload = {
                    conv_id: convId,
                    category_id: categoryId,
                    device_id: deviceId,
                };
                const fetchOptions: RequestInit = {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${securityKey}`
                    },
                    body: JSON.stringify(payload),
                };

                const response = await fetch(url, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        if (responseData.result === "success") {
                            return true;
                        } else if (responseData.result === "failed") {
                            return false;
                        } else {
                            console.error(
                                "SetConversationCategory SDK error: Received OK status but unexpected response content.",
                                responseData
                            );
                            return false;
                        }
                    } catch (jsonError) {
                        console.error(
                            "SetConversationCategory SDK error: Failed to parse JSON from OK response.",
                            jsonError
                        );
                        return false;
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                        `SetConversationCategory SDK error: HTTP error! status: ${response.status}, body: ${errorBody}`
                    );
                    return false;
                }
            } catch (error) {
                console.error(
                    `SetConversationCategory SDK connection error (attempt ${attempt + 1}/${MAX_SEND_RETRIES}):`,
                    error
                );
                if (attempt < MAX_SEND_RETRIES - 1) {
                    await libMisc.wait(SEND_RETRY_DELAY_MS);
                } else {
                    console.error("SetConversationCategory SDK error: All retry attempts failed.");
                }
            }
        }
        return false;
    }

    public async toggleUserCategorySubscription(
        categoryId: string,
        state: "ON" | "OFF"
    ): Promise<boolean> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const deviceId = serviceSync.getDeviceId();
        const url = `${apiBaseUrl}/toggle_user_category_subscription`;

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                const payload = {
                    category_id: categoryId,
                    state: state,
                    device_id: deviceId,
                };
                const fetchOptions: RequestInit = {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${securityKey}`
                    },
                    body: JSON.stringify(payload),
                };

                const response = await fetch(url, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        if (responseData.result === "success") {
                            return true;
                        } else if (responseData.result === "failed") {
                            return false;
                        } else {
                            console.error(
                                "ToggleUserCategorySubscription SDK error: Received OK status but unexpected response content.",
                                responseData
                            );
                            return false;
                        }
                    } catch (jsonError) {
                        console.error(
                            "ToggleUserCategorySubscription SDK error: Failed to parse JSON from OK response.",
                            jsonError
                        );
                        return false;
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                        `ToggleUserCategorySubscription SDK error: HTTP error! status: ${response.status}, body: ${errorBody}`
                    );
                    return false;
                }
            } catch (error) {
                console.error(
                    `ToggleUserCategorySubscription SDK connection error (attempt ${attempt + 1}/${MAX_SEND_RETRIES}):`,
                    error
                );
                if (attempt < MAX_SEND_RETRIES - 1) {
                    await libMisc.wait(SEND_RETRY_DELAY_MS);
                } else {
                    console.error("ToggleUserCategorySubscription SDK error: All retry attempts failed.");
                }
            }
        }
        return false;
    }

    public async createTrailer(
        trailerData: Partial<TrailerRecord>
    ): Promise<{ trailer_id: number } | null> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const url = `${apiBaseUrl}/trailer`;

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                const payload = { data: trailerData };
                const fetchOptions: RequestInit = {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${securityKey}`
                    },
                    body: JSON.stringify(payload),
                };

                const response = await fetch(url, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        if (responseData.result === "success" && responseData.trailer_id) {
                            return { trailer_id: responseData.trailer_id };
                        } else {
                            console.error(
                                responseData
                            );
                        }
                    } catch (jsonError) {
                        console.error(
                            jsonError
                        );
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                    );
                }
            } catch (error) {
                console.error(
                    error
                );
            }

            if (attempt < MAX_SEND_RETRIES - 1) {
                await libMisc.wait(SEND_RETRY_DELAY_MS);
            }
        }

        return null;
    }

    public async updateTrailer(
        trailerId: string,
        trailerDelta: Partial<TrailerRecord>
    ): Promise<boolean> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const url = `${apiBaseUrl}/trailer/${trailerId}`;

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                const payload = { data: trailerDelta };
                const fetchOptions: RequestInit = {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${securityKey}`
                    },
                    body: JSON.stringify(payload),
                };

                const response = await fetch(url, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        if (responseData.result === "success") {
                            return true;
                        } else {
                            console.error(
                                responseData
                            );
                        }
                    } catch (jsonError) {
                        console.error(
                            jsonError
                        );
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                    );
                }
            } catch (error) {
                console.error(
                    error
                );
            }

            if (attempt < MAX_SEND_RETRIES - 1) {
                await libMisc.wait(SEND_RETRY_DELAY_MS);
            }
        }

        return false;
    }

    public async uploadImage(
        imageBlob: Blob
    ): Promise<{ id: string; path: string } | null> {
        const { apiBaseUrl, securityKey } = getAuthInfo();
        const url = `${apiBaseUrl}/upload_image`;

        for (let attempt = 0; attempt < MAX_SEND_RETRIES; attempt++) {
            try {
                const fetchOptions: RequestInit = {
                    method: "POST",
                    headers: {
                        "Content-Type": imageBlob.type,
                        "Authorization": `Bearer ${securityKey}`
                    },
                    body: imageBlob,
                };

                const response = await fetch(url, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        if (responseData.result === "success" && responseData.path) {
                            return { id: responseData.id, path: responseData.path };
                        } else {
                            console.error(
                                "uploadImage SDK error: Received OK status but unexpected response content.",
                                responseData
                            );
                        }
                    } catch (jsonError) {
                        console.error(
                            "uploadImage SDK error: Failed to parse JSON from OK response.",
                            jsonError
                        );
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                        `uploadImage SDK error: HTTP error! status: ${response.status}, body: ${errorBody}`
                    );
                }
            } catch (error) {
                console.error(
                    `uploadImage SDK connection error (attempt ${attempt + 1}/${MAX_SEND_RETRIES}):`,
                    error
                );
            }

            if (attempt < MAX_SEND_RETRIES - 1) {
                await libMisc.wait(SEND_RETRY_DELAY_MS);
            }
        }

        console.error("uploadImage SDK error: All retry attempts failed.");
        return null;
    }

    public async decodeTrailerSticker(
        imageBlob: Blob
    ): Promise<DecodedTrailerData | null> {
        const url = `https://ai.wholehog.io`;

        for (let attempt = 0; attempt < MAX_AI_DECODER_RETRIES; attempt++) {
            try {
                const formData = new FormData();
                formData.append('company_name', '');
                formData.append('company_number', '');
                formData.append('location', '');
                formData.append('version', '1');
                formData.append('poupload', imageBlob);

                const fetchOptions: RequestInit = {
                    method: "POST",
                    body: formData,
                };

                const response = await fetch(url, fetchOptions);

                if (response.ok) {
                    try {
                        const responseData = await response.json();
                        const rawCondition = String(responseData.condition || '');
                        const normalizedCondition = rawCondition ? rawCondition.charAt(0).toUpperCase() + rawCondition.slice(1).toLowerCase() : '';

                        const decodedData: DecodedTrailerData = {
                            vin: String(responseData.vin || ''),
                            condition: normalizedCondition,
                            trailer_make: String(responseData.trailer_make || ''),
                            trailer_model: String(responseData.trailer_model || ''),
                            model_year: String(responseData.model_year || ''),
                            axles: String(responseData.axles || ''),
                            length_ft: String(responseData.length_ft || ''),
                            length_in: String(responseData.length_in || ''),
                            gvwr: String(responseData.gvwr || ''),
                            gawr: String(responseData.gawr || ''),
                            description: (responseData.ai_text || '').trim(),
                            trailer_type: (responseData.all?.TrailerBodyType || '').trim(),
                        };
                        return decodedData;
                    } catch (jsonError) {
                        console.error(
                            "decodeTrailerSticker SDK error: Failed to parse JSON from OK response.",
                            jsonError
                        );
                    }
                } else {
                    let errorBody = "";
                    try {
                        errorBody = await response.text();
                    } catch {
                        errorBody = "(Could not read error response body)";
                    }
                    console.error(
                        `decodeTrailerSticker SDK error: HTTP error! status: ${response.status}, body: ${errorBody}`
                    );
                }
            } catch (error) {
                console.error(
                    `decodeTrailerSticker SDK connection error (attempt ${attempt + 1}/${MAX_AI_DECODER_RETRIES}):`,
                    error
                );
            }

            if (attempt < MAX_AI_DECODER_RETRIES - 1) {
                await libMisc.wait(AI_DECODER_RETRY_DELAY_MS);
            }
        }

        console.error("decodeTrailerSticker SDK error: All retry attempts failed.");
        return null;
    }
}

export const libSdk = new LibSdk();