import { useCallback } from "react";
import Icon from "../../commons/Icon";
import { serviceSync } from "../../../services/sync.service";
import EventPane from "../../commons/EventPane";
import { useAtom } from "jotai";

export type MessagingThreadNameProps = {
    name: string;
}

export default function MessagingThreadName({ name }: MessagingThreadNameProps) {
    const [categories] = useAtom(serviceSync.atomCategories);
    const [categoryId] = useAtom(serviceSync.atomCurrentConversationCategory);

    const backClickHandler = useCallback(() => {
        serviceSync.closeMobileThread();
    }, []);

    const categoryShort = categories[categoryId]?.shortForm || "";

    return (
        <div className={`relative w-full md:w-auto h-full flex items-center px-[22px] font-bold text-gray-700 text-[19px] md:text-[16px] justify-center md:justify-start`}>
            <div className="absolute left-0 top-0 bottom-0 flex items-center text-gray-500 md:hidden pl-[6vw]">
                <div className="relative">
                    <Icon className="relative top-[4px]" name="bxs-chevron-left" size="32px" />
                    <EventPane overlapX={7} onClick={backClickHandler} />
                </div>
            </div>
            <div className="relative top-[1px] flex items-center gap-[8px]">
                <span className="">{name}</span>
                {!!categoryShort && <span className="md:hidden relative top-[2px] text-[#b7bcc5] text-[12px]">{categoryShort}</span>}
            </div>
        </div>
    );
}