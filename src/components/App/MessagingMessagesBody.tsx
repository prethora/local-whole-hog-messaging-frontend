import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
import MessagingThreadName from "./MessagingHeader/MessagingThreadName";
import MessagingHeaderNetworkStatus from "./MessagingHeader/MessagingHeaderNetworkStatus";
import MessagingThread from "./MessagingBody/MessagingThread";
import { useCallback } from "react";
import { MessagingThreadLoadOlderMessagesResponse } from "./MessagingBody/MessagingThread.types";
import { libMisc } from "../../lib/misc";
import MessagingThreadViewImageMedia from "./MessagingBody/MessagingThread/MessagingThreadViewImageMedia";
import backPngPath from "./MessagingMessagesBody/back.png";
import MessagingThreadCategoryAssigment from "./MessagingMessagesBody/MessagingThreadCategoryAssigment";
import { s } from "../../lib/styler";

export type MessagingMessagesBodyProps = {
}

export default function MessagingMessagesBody({ }: MessagingMessagesBodyProps) {
    const [name] = useAtom(serviceSync.atomCurrentConversationName);
    const [conversations] = useAtom(serviceSync.atomConversations);
    const [messageThreadKeyCounter] = useAtom(serviceSync.atomMessageThreadKeyCounter);
    const [messages] = useAtom(serviceSync.atomMessages);

    const loadOlderMessagesHandler = useCallback(async () => {
        return new Promise<MessagingThreadLoadOlderMessagesResponse>(async (resolve) => {
            await libMisc.wait(1000);
            resolve(serviceSync.loadOlderMessages());
        });

    }, [messages]);

    return (
        <div className="flex flex-col w-full h-full relative"
            style={{
                backgroundImage: `url(${backPngPath})`,
                backgroundRepeat: 'repeat',
                backgroundSize: '180px 180px',
            }}>
            <div className={s("basis-[70px] flex justify-between items-center bg-[#f6f6f6]", {
                "invisible": conversations.length === 0
            })}>
                <MessagingThreadName name={name.trim() || "(unknown)"} />
                <MessagingThreadCategoryAssigment />
            </div>
            <div className={s("flex-grow border-gray-300 relative", {}, [
                ["", "border-t", conversations.length === 0]
            ])}>
                <div className="absolute left-0 top-0 w-full h-full">
                    <MessagingThread key={messageThreadKeyCounter} messages={messages} onLoadOlderMessages={loadOlderMessagesHandler} />
                </div>
            </div>
            <MessagingThreadViewImageMedia />
        </div>
    );
}