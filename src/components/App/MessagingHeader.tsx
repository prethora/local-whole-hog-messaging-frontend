import MessagingSearch from "./MessagingHeader/MessagingSearch";
import MessagingThreadName from "./MessagingHeader/MessagingThreadName";
import MessagingHeaderNetworkStatus from "./MessagingHeader/MessagingHeaderNetworkStatus";
import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
export type MessagingHeaderProps = {
}

export default function MessagingHeader({ }: MessagingHeaderProps) {
    const [name] = useAtom(serviceSync.atomCurrentConversationName);
    return (
        <div className={`w-full h-full flex`}>
            <div className="basis-[298px] ">
                <MessagingSearch />
            </div>
            <div className="flex-1 border-l border-gray-300 flex justify-between items-center">
                <MessagingThreadName name={name.trim() || "(unknown)"} />
                <MessagingHeaderNetworkStatus />
            </div>
        </div>
    );
}