import { useAtom } from "jotai";
import { atomStore, serviceSync } from "../../../services/sync.service";
import { useCallback } from "react";

export type MessagingThreadCategoryAssigmentProps = {
}

export default function MessagingThreadCategoryAssigment({ }: MessagingThreadCategoryAssigmentProps) {
    const [categories] = useAtom(serviceSync.atomCategories);
    const [categoryId] = useAtom(serviceSync.atomCurrentConversationCategory);
    const changeHandler = useCallback(async (newCategoryId: string) => {
        const convId = serviceSync.getCurrentConversationId();
        await serviceSync.fastData.setConversationCategory(convId, newCategoryId, () => {
            atomStore.set(serviceSync.atomCurrentConversationCategoryCounter, x => x + 1);
        });
        await serviceSync.queueSetConversationCategory(convId, newCategoryId);
    }, []);
    return (
        <div className="pr-[25px] hidden md:block">
            <select className="bg-transparent outline-0" value={categoryId} onChange={(e) => changeHandler(e.target.value)}>
                <option value="">No Category</option>
                {Object.entries(categories).filter(([categoryId]) => categoryId !== "all").map(([value, { longForm, shortForm }]) => (
                    <option key={value} value={value}>{longForm}</option>
                ))}
            </select>
        </div>
    );
}