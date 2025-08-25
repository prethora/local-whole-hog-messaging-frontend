import { useAtom } from "jotai";
import { serviceSync } from "../../../services/sync.service";
import Icon from "../../commons/Icon";
import { s } from "../../../lib/styler";
import { useCallback, useEffect, useRef, useState } from "react";

export default function UnitSearch() {
    const [selectionMode] = useAtom(serviceSync.atomUnitSelectionMode);
    const [searchActive, setSearchActive] = useAtom(serviceSync.atomUnitSearchActive);
    const [searchFilter, setSearchFilter] = useAtom(serviceSync.atomUnitSearchFilter);
    const [inputVisible, setInputVisible] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleSearchIconClick = useCallback(() => {
        setSearchActive(true);
    }, [setSearchActive]);

    const handleCloseClick = useCallback(() => {
        setInputVisible(false);
        setSearchActive(false);
        setSearchFilter("");
    }, [setSearchActive, setSearchFilter]);

    // ADDED: Handler for key presses on the input
    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            handleCloseClick();
        }
    }, [handleCloseClick]);

    const handleBackdropTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
        if (e.propertyName === 'width' && searchActive) {
            setInputVisible(true);
        }
    };

    useEffect(() => {
        if (inputVisible) {
            inputRef.current?.focus();
        }
    }, [inputVisible]);

    // In selection mode, the main panel's close button handles closing the search.
    // We need to listen for searchActive becoming false to hide the input.
    useEffect(() => {
        if (!searchActive) {
            setInputVisible(false);
            setSearchFilter("");
        }
    }, [searchActive, setSearchFilter]);

    return (
        <div className="absolute-frame pointer-events-none flex items-center px-[6vw] md:px-[25px]">
            {/* Search Icon */}
            <div className={s("pointer-events-auto", {}, [
                ["absolute left-[6vw] md:left-[25px]", "absolute right-[6vw] md:right-[25px]", selectionMode]
            ])}>
                <div className={s("transition-opacity duration-300 relative top-[3px] cursor-pointer", {}, [["opacity-100", "opacity-0 pointer-events-none", !searchActive]])}>
                    <Icon className="text-[#666] hover:text-[#888] duration-200" name="bx-search" size="26px" onClick={handleSearchIconClick} activeExpand={5} />
                </div>
            </div>

            {/* Backdrop */}
            <div
                onTransitionEnd={handleBackdropTransitionEnd}
                className={s(
                    "absolute h-[40px] bg-white border border-gray-300 rounded-md transition-all duration-300",
                    {},
                    [
                        ["right-[calc(6vw+40px)]", "left-[6vw] md:left-[25px]", !selectionMode],
                        [
                            "w-[calc(100%-12vw-40px)] md:w-[calc(100%-90px)] opacity-100",
                            "w-[50px] opacity-0",
                            searchActive
                        ]
                    ]
                )}
            />

            {/* Search Input */}
            <div className={s("absolute left-0 w-full h-full pointer-events-none flex items-center transition-opacity duration-200", {}, [
                ["opacity-100", "opacity-0", inputVisible],
                ["pl-[6vw] pr-[calc(6vw+40px)] md:pl-[25px] md:pr-[65px]", "px-[6vw]", selectionMode]
            ])}>
                <input
                    ref={inputRef}
                    type="text"
                    placeholder="Search Units"
                    className={s("w-full h-[40px] font-normal bg-transparent border-0 outline-none focus:ring-0 text-gray-700 text-[13px] pl-[12px]", {}, [
                        ["pointer-events-auto", "pointer-events-none", searchActive]
                    ])}
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    onKeyDown={handleKeyDown} // ADDED: Attach the key down handler
                />
            </div>

            {/* Internal Close Button (for View mode only) */}
            {!selectionMode && (
                <div className={s("absolute top-[2px] h-full flex flex-col justify-center right-[6vw]  pointer-events-auto transition-opacity duration-300", {}, [
                    ["opacity-100", "opacity-0 pointer-events-none", searchActive]
                ])}>
                    <Icon name="bx-x" size="30px" color="#666" onClick={handleCloseClick} />
                </div>
            )}
        </div>
    );
}