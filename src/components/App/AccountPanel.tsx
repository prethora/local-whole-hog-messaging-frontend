import { useCallback } from "react";
import Icon from "../commons/Icon";
import { useAtom } from "jotai";
import { getAuthInfo, serviceSync } from "../../services/sync.service";
import { s } from "../../lib/styler";
import AvatarIcon from "../commons/AvatarIcon";
import Toggle from "@prethora/react-toggle";
import EventPane from "../commons/EventPane";
import PanelSlideUp from "../commons/PanelSlideUp";

export type AccountPanelProps = {
}

export default function AccountPanel({ }: AccountPanelProps) {
    const [openedPanel] = useAtom(serviceSync.atomOpenedPanel);
    const { username } = getAuthInfo();
    const [categories] = useAtom(serviceSync.atomCategories);
    const [userCategories] = useAtom(serviceSync.atomUserCategories);

    const handleMenuClick = useCallback(() => {
        serviceSync.openSideBar();
    }, []);

    const handleSignoutClick = useCallback(() => {
        document.location = "/?signout=true";
    }, []);

    const handleCategoryToggle = useCallback(async (categoryId: string, state: "ON" | "OFF") => {
        await serviceSync.queueToggleUserCategorySubscription(categoryId, state);
    }, []);

    const allIsChecked = !!userCategories["all"];

    return (
        <PanelSlideUp open={openedPanel === "account"}>
            <div className="absolute-frame bg-white flex flex-col">
                <div className="basis-[70px] bg-[#f6f6f6] border-b border-gray-300 flex justify-center items-center font-bold text-gray-700 relative text-[19px]">
                    <span className="relative top-[1px]">Account</span>
                    <div className="absolute-frame flex items-center pl-[6vw]">
                        <div className="relative">
                            <Icon className="relative top-[4px]" name="bx-menu" size="32px" />
                            <EventPane overlapX={7} overlapBottom={7} onClick={handleMenuClick} />
                        </div>
                    </div>
                </div>
                <div className="flex-grow relative">
                    <div className="absolute-frame flex flex-col items-center overflow-y-auto py-[30px]">
                        <div className="">
                            <AvatarIcon size={window.innerWidth * 0.3} />
                        </div>
                        <div className="pt-[3px]">
                            {username}
                        </div>
                        <div className="w-full px-[50px] pt-[10vw] flex flex-col gap-[17px]">
                            {Object.entries(categories).map(([categoryId, { longForm, shortForm }]) => (
                                <div key={categoryId} className="flex justify-between items-center">
                                    <div className="flex items-center gap-[9px] text-[4.3vw]">
                                        {longForm}
                                        {categoryId !== "all" && <span className="relative top-[1px] text-gray-400 text-[3.4vw]">{shortForm}</span>}
                                    </div>
                                    <label className="relative top-[2px]">
                                        <Toggle
                                            checked={!!userCategories[categoryId]}
                                            icons={false}
                                            disabled={categoryId !== "all" && allIsChecked}
                                            onChange={(e) => {
                                                handleCategoryToggle(categoryId, e.target.checked ? "ON" : "OFF");
                                            }}
                                        />
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div style={{
                    flexBasis: "calc((env(safe-area-inset-bottom, 0px) / 2) + 65px)"
                }} className="bg-[#caa24e] active:bg-[#caa24e]/90 font-bold border-t border-gray-300 flex justify-center items-center text-white" onClick={handleSignoutClick}>
                    <div style={{
                        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) / 4)"
                    }}>Signout</div>
                </div>
            </div>
        </PanelSlideUp>
    );
}