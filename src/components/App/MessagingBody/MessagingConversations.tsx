import { useAtom } from "jotai";
import { ConversationHeader } from "../../../types";
import MessagingConversationHeader from "./MessagingConversations/MessagingConversationHeader";
import { serviceSync } from "../../../services/sync.service";
import Icon from "../../commons/Icon";
export type MessagingConversationsProps = {
}

export default function MessagingConversations({ }: MessagingConversationsProps) {
    const [conversations] = useAtom(serviceSync.atomConversations);
    const [selectedConversation] = useAtom(serviceSync.atomSelectedConversation);
    const [visibleConversationAndMessageMap] = useAtom(serviceSync.atomVisibleConversationAndMessageMap);

    return (
        <>
            {conversations.length > 0 && (
                <div className={`flex flex-col w-full`}>
                    {conversations.filter(({ id }) => !!visibleConversationAndMessageMap.conversations[id]).map((header) => (
                        <MessagingConversationHeader
                            key={header.id}
                            header={header}
                            selected={header.id === selectedConversation}
                            onClick={() => {
                                serviceSync.selectConversation(header.id);
                            }}
                        />
                    ))}
                </div>
            )}
            {conversations.length === 0 && (
                <div className={`flex flex-col w-full h-full`}>
                    <div className="flex flex-col items-center justify-center md:justify-start md:pt-[30px] text-gray-300 h-full">
                        <Icon className="text-[13vw] md:text-[36px]" name="bx-chat" size="" />
                        <span className="text-[6vw] md:text-[14px]">No Conversations</span>
                        <div className="h-[17vw] md:hidden"></div>
                    </div>
                </div>
            )}
        </>
    );
}