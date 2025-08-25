import { s } from "../../lib/styler";

export type PanelSlideUpProps = {
    children: React.ReactNode;
    open: boolean;
    isPopup?: boolean;
}

export default function PanelSlideUp({ children, open, isPopup = false }: PanelSlideUpProps) {
    return (
        <div className={s(`absolute-frame duration-200 transition-all`, {
            "z-10": !isPopup && open,
            "z-20": isPopup,
        }, [
            ["translate-y-[0px] opacity-100", "translate-y-[40px] opacity-0 pointer-events-none", open]
        ])}>{children}</div>
    );
}