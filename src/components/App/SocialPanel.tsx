import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
import PanelSlideUp from "../commons/PanelSlideUp";
import Icon from "../commons/Icon";
import EventPane from "../commons/EventPane";
import { useCallback } from "react";

export type SocialPanelProps = {
}

export default function SocialPanel({ }: SocialPanelProps) {
    const [openedPanel] = useAtom(serviceSync.atomOpenedPanel);

    const handleMenuClick = useCallback(() => {
        serviceSync.openSideBar();
    }, []);

    return (
        <PanelSlideUp open={openedPanel === "social"}>
            <div className="absolute-frame bg-white flex flex-col">
                <div className="basis-[70px] bg-[#f6f6f6] border-b border-gray-300 flex justify-center items-center font-bold text-gray-700 relative text-[19px]">
                    <span className="relative top-[1px]">Social</span>
                    <div className="absolute-frame flex items-center pl-[6vw]">
                        <div className="relative">
                            <Icon className="relative top-[4px]" name="bx-menu" size="32px" />
                            <EventPane overlapX={7} overlapBottom={7} onClick={handleMenuClick} />
                        </div>
                    </div>
                </div>
            </div>
        </PanelSlideUp>
    );
}