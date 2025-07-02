import { ConversationHeader, ThreadMessage } from "../../types";
import MessagingConversations from "./MessagingBody/MessagingConversations";
import MessagingThread from "./MessagingBody/MessagingThread";
import MessagingConversationsScrollToTopButton from "./MessagingBody/MessagingConversationsScrollToTopButton";
import { useTrackScrollTop } from "../../lib/hooks/TrackScrollTop.hook";
import { useCallback, useEffect, useState } from "react";
import { libMisc } from "../../lib/misc";
import { MessagingThreadLoadOlderMessagesResponse } from "./MessagingBody/MessagingThread.types";
import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
export type MessagingBodyProps = {
}

export default function MessagingBody({ }: MessagingBodyProps) {
    const { ref: scrollDivRef, scrollTop, scrollTo } = useTrackScrollTop();

    const [messages] = useAtom(serviceSync.atomMessages);

    const [messageThreadKeyCounter] = useAtom(serviceSync.atomMessageThreadKeyCounter);

    const loadOlderMessagesHandler = useCallback(async () => {
        return new Promise<MessagingThreadLoadOlderMessagesResponse>(async (resolve) => {
            await libMisc.wait(1000);
            resolve(serviceSync.loadOlderMessages());
        });

    }, [messages]);

    return (
        <div className={`w-full h-full flex relative`}>
            <div className="basis-[298px] relative">
                <div ref={scrollDivRef} className="absolute left-0 top-0 w-full h-full overflow-y-auto">
                    <MessagingConversations />
                </div>
                <MessagingConversationsScrollToTopButton scrollTop={scrollTop} onClick={() => {
                    scrollTo({ top: 0, behavior: "smooth" });
                }} />
            </div>
            <div className="flex-1 relative border-l border-gray-300">
                <div className="absolute left-0 top-0 w-full h-full">
                    <MessagingThread key={messageThreadKeyCounter} messages={messages} onLoadOlderMessages={loadOlderMessagesHandler} />
                </div>
            </div>
        </div>
    );
}