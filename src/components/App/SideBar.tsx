import { useAtom } from "jotai";
import { s } from "../../lib/styler";
import { serviceSync } from "../../services/sync.service";
import { useCallback } from "react";
import Icon from "../commons/Icon";
import SideBarContent from "./SideBar/SideBarContent";

export type SideBarProps = {
}

export default function SideBar({ }: SideBarProps) {
    const [sideBarOpen, setSideBarOpen] = useAtom(serviceSync.atomSideBarOpen);
    const handleBackClick = useCallback(() => {
        setSideBarOpen(false);
    }, []);
    return (
        <div className="absolute-frame pointer-events-none z-20">
            <div className={s("absolute-frame transition-colors duration-300 active:bg-black/50", {}, [
                ["bg-black/40 pointer-events-auto", "bg-transparent pointer-events-none", sideBarOpen]
            ])} onClick={handleBackClick}>
                <div className={s("absolute top-[17px] right-[17px] transition-opacity", {}, [
                    ["opacity-100", "opacity-0", sideBarOpen]
                ])}>
                    <Icon name="bx-x" size="38px" color="#ddd" disabled />
                </div>
            </div>
            <div className={s("absolute left-0 top-0 bottom-0 right-[80px] bg-white max-w-[300px] transition-transform duration-300 pointer-events-auto", {}, [
                ["translate-x-0", "translate-x-[-100%]", sideBarOpen]
            ])}>
                <SideBarContent />
            </div>
        </div>
    );
}