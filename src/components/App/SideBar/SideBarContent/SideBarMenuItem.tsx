import { s } from "../../../../lib/styler";
import Icon from "../../../commons/Icon";

export type SideBarMenuItemProps = {
    iconName: string;
    text: string;
    iconShiftClass?: string;
    selected?: boolean;
    onClick?: () => void;
}

export default function SideBarMenuItem({ iconName, text, iconShiftClass = "top-[0px]", selected = false, onClick }: SideBarMenuItemProps) {
    return (
        <div className={s("flex  items-center py-[5px] active:bg-gray-100 pl-[15px]", {}, [
            ["text-blue-400", "text-gray-400", selected]
        ])} onClick={onClick}>
            <div className={`relative ${iconShiftClass}`}><Icon name={iconName} size="32px" /></div>
            <div className={s("pl-[20px] font-[500] relative top-[-1px]", {}, [
                ["text-blue-500", "text-gray-500", selected]
            ])}>{text}</div>
        </div>
    );
}