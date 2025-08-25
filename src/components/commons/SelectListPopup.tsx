import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
import PanelSlideUp from "./PanelSlideUp";
import Icon from "./Icon";
import EventPane from "./EventPane";
import { s } from "../../lib/styler";
import { useCallback } from "react";

export default function SelectListPopup() {
    const [popupState, setPopupState] = useAtom(serviceSync.atomSelectListPopupState);

    const handleClose = useCallback(() => {
        setPopupState(null);
    }, [setPopupState]);

    const handleSelect = useCallback((id: string) => {
        popupState?.onSelect(id);
        setPopupState(null);
    }, [popupState, setPopupState]);

    // if (!popupState) {
    //     return null;
    // }

    return (
        <PanelSlideUp open={!!popupState} isPopup>
            <div className="absolute-frame bg-white flex flex-col">
                <div className="basis-[70px] bg-[#f6f6f6] border-b border-gray-300 flex justify-center items-center font-bold text-gray-700 relative text-[19px]">
                    <span className="relative top-[1px]">{popupState?.title || ""}</span>
                    <div className="absolute-frame flex items-center justify-end pr-[6vw]">
                        <div className="relative">
                            <Icon className="relative top-[2px]" name="bx-x" size="32px" />
                            <EventPane overlapX={7} overlapY={7} onClick={handleClose} />
                        </div>
                    </div>
                </div>
                <div className="flex-grow relative">
                    <div className="absolute-frame overflow-y-auto">
                        {Object.entries(popupState?.options || {}).map(([id, text]) => (
                            <div key={id} className="relative">
                                <div className={s(
                                    'p-4 border-b border-gray-200 text-sm',
                                    { 'bg-blue-50 text-blue-600 font-semibold': id === popupState?.selectedId },
                                    []
                                )}>
                                    {text}
                                </div>
                                <EventPane overlapAll={0} onClick={() => handleSelect(id)} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </PanelSlideUp>
    );
}