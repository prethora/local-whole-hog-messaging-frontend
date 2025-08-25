import { useCallback } from "react";
import Icon from "../../commons/Icon";
// import logoSrc from "./assets/logo.png";
import logoSrc from "./assets/logo-100x100.png";
import SideBarMenuItem from "./SideBarContent/SideBarMenuItem";
import { serviceSync } from "../../../services/sync.service";
import { useAtom } from "jotai";

export type SideBarContentProps = {
}

export default function SideBarContent({ }: SideBarContentProps) {
    const [openedPanel, setOpenedPanel] = useAtom(serviceSync.atomOpenedPanel);
    const [_, setUnitSelectionMode] = useAtom(serviceSync.atomUnitSelectionMode);

    const handleMessagesClick = useCallback(() => {
        serviceSync.closeSideBar();
        setOpenedPanel("messages");
    }, []);

    const handleUnitsClick = useCallback(() => {
        serviceSync.closeSideBar();
        serviceSync.clearUnitsPanelSearch();
        setOpenedPanel("units");
        setUnitSelectionMode(false);
    }, [setOpenedPanel, setUnitSelectionMode]);

    const handleSocialClick = useCallback(() => {
        serviceSync.closeSideBar();
        setOpenedPanel("social");
    }, []);

    const handleAccountClick = useCallback(() => {
        serviceSync.closeSideBar();
        setOpenedPanel("account");
    }, []);
    return (
        <div className="px-[30px]">
            <div className="flex items-center justify-between py-[40px]">
                <div className="flex items-center justify-center w-[70px] h-[70px] bg-[#f7e176]">
                    <img className="w-[85%]" src={logoSrc} />
                </div>
                <div className="font-bold text-gray-700 text-[18px]">WHOLE HOG</div>
            </div>
            <div className="">
                <SideBarMenuItem iconName="bxs-chat" text="Messages" onClick={handleMessagesClick} iconShiftClass="top-[2px]" selected={openedPanel === "messages"} />
                <SideBarMenuItem iconName="bxs-truck" text="Units" onClick={handleUnitsClick} selected={openedPanel === "units"} />
                {/* <SideBarMenuItem iconName="bxl-facebook" text="Social" onClick={handleSocialClick} selected={openedPanel === "social"} /> */}
                <SideBarMenuItem iconName="bxs-user" text="Account" onClick={handleAccountClick} selected={openedPanel === "account"} />
            </div>
        </div>
    );
}