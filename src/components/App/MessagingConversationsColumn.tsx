import { useCallback } from "react";
import { useTrackScrollTop } from "../../lib/hooks/TrackScrollTop.hook";
import EventPane from "../commons/EventPane";
import Icon from "../commons/Icon";
import MessagingConversations from "./MessagingBody/MessagingConversations";
import MessagingConversationsScrollToTopButton from "./MessagingBody/MessagingConversationsScrollToTopButton";
import MessagingHeaderNetworkStatus from "./MessagingHeader/MessagingHeaderNetworkStatus";
import MessagingSearch from "./MessagingHeader/MessagingSearch";
import { serviceSync } from "../../services/sync.service";
import AvatarIcon from "../commons/AvatarIcon";

export type MessagingConversationsColumnProps = {
}

export default function MessagingConversationsColumn({ }: MessagingConversationsColumnProps) {
    const { ref: scrollDivRef, scrollTop, scrollTo } = useTrackScrollTop();

    const handlerAvatarClick = useCallback(() => {
        serviceSync.openAccountPanel();
    }, []);

    return (
        <div className="flex flex-col w-full h-full">
            <div className="basis-[82px] md:basis-[70px] flex items-center">
                <div className="md:hidden items-center mr-[-12px] pl-[22px]">
                    <div className="relative">
                        <AvatarIcon size={40} />
                        <EventPane onClick={handlerAvatarClick} />
                    </div>
                </div>
                <MessagingSearch />
            </div>
            <div className="flex-grow relative border-t border-gray-300">
                <div ref={scrollDivRef} className="absolute left-0 top-0 w-full h-full overflow-y-auto">
                    <MessagingConversations />
                </div>
                <MessagingConversationsScrollToTopButton scrollTop={scrollTop} onClick={() => {
                    scrollTo({ top: 0, behavior: "smooth" });
                }} />
                <MessagingHeaderNetworkStatus />
            </div>
        </div>
    );
}