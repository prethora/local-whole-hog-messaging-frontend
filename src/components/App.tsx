import MessagingHeader from "./App/MessagingHeader";
import MessagingBody from "./App/MessagingBody";
import { useAtom } from 'jotai';
import LoadingMessages from "./App/LoadingMessages";
import { serviceSync } from '../services/sync.service';
import { useEffect } from "react";
import { libMisc } from "../lib/misc";
import MessagingConversationsColumn from "./App/MessagingConversationsColumn";
import MessagingMessagesBody from "./App/MessagingMessagesBody";
import { s } from "../lib/styler";
import { useSingleEffect } from "../lib/hooks/SingleEffect.hook";
import AccountPanel from "./App/AccountPanel";
import SideBar from "./App/SideBar";
import UnitsPanel from "./App/UnitsPanel";
import SocialPanel from "./App/SocialPanel";
import ViewUnitPopup from "./App/ViewUnitPopup";
import ViewUnitImagesPopup from "./App/ViewUnitImagesPopup";
import CreateEditUnitPopup from "./App/CreateEditUnitPopup";
import EditUnitPhotosPopup from "./App/EditUnitPhotosPopup";
import SelectListPopup from "./commons/SelectListPopup";
import ConfirmationModal from "./commons/ConfirmationModal";
import ProcessingPopup from "./commons/ProcessingPopup";
import AddUnitMethodPopup from "./commons/AddUnitMethodPopup";
import ImageSourceSelectionPopup from "./commons/ImageSourceSelectionPopup";

export default function App() {
    const [appLoaded] = useAtom(serviceSync.atomAppLoaded);
    const [_, setSearchShortcutCounter] = useAtom(serviceSync.atomSearchShortcutCounter);
    const [mobileThreadOpen, setMobileThreadOpen] = useAtom(serviceSync.atomMobileThreadOpen);

    useEffect(() => {
        let cb: any;
        document.addEventListener("keydown", cb = (event: KeyboardEvent) => {
            const modKey = libMisc.isMac ? event.metaKey : event.ctrlKey;

            if (modKey && event.key.toLowerCase() === "f") {
                event.preventDefault();
                setSearchShortcutCounter((x) => x + 1);
            }
        });
        return () => {
            document.removeEventListener("keydown", cb);
        };
    }, []);

    useEffect(() => {
        if (appLoaded) {
            setTimeout(() => {
                serviceSync.splashScreenQueryApp();
            }, 150);
        }
    }, [appLoaded]);

    return (
        <div className="fixed left-0 top-0 h-full w-full" style={{
            paddingTop: "env(safe-area-inset-top, 0px)"
        }}>
            <div className="w-full h-full relative">
                <div className="absolute-frame">
                    {appLoaded && (
                        <div className="w-full h-full flex relative">
                            <div className="w-full md:basis-[298px] md:w-auto">
                                <MessagingConversationsColumn />
                            </div>
                            <div className={s("transition-all duration-200 md:pointer-events-auto md:translate-y-[0px] md:opacity-100 md:flex-grow md:border-l md:border-gray-300 md:block absolute left-0 top-0 w-full h-full md:static md:w-auto md:h-auto", {}, [
                                ["opacity-100 pointer-events-auto translate-y-[0px]", "translate-y-[40px] opacity-0 pointer-events-none", mobileThreadOpen]
                            ])}>
                                <MessagingMessagesBody />
                            </div>
                            <AccountPanel />
                            <UnitsPanel />
                            <SocialPanel />
                            <ViewUnitPopup />
                            <ViewUnitImagesPopup />
                            <CreateEditUnitPopup />
                            <EditUnitPhotosPopup />
                            <SelectListPopup />
                            <ConfirmationModal />
                            <ProcessingPopup />
                            <AddUnitMethodPopup />
                            <ImageSourceSelectionPopup />
                            <SideBar />
                        </div>
                    )}
                    {!appLoaded && (
                        <LoadingMessages />
                    )}
                </div>
            </div>
            <div className="pointer-events-none absolute top-0 bottom-0 left-0 w-[1px] bg-gray-300 hidden md:block"></div>
        </div>
    );
}