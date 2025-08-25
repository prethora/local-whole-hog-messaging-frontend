export type EventPaneProps = {
    className?: string;
    overlapX?: number;
    overlapY?: number;
    overlapLeft?: number;
    overlapTop?: number;
    overlapRight?: number;
    overlapBottom?: number;
    overlapAll?: number;
    activeClass?: string;
    onClick?: (e: React.MouseEvent<HTMLElement, MouseEvent>) => void;
}

export default function EventPane({
    className = "",
    overlapAll = 5,
    overlapX = overlapAll,
    overlapY = overlapAll,
    overlapLeft = overlapX,
    overlapRight = overlapX,
    overlapTop = overlapY,
    overlapBottom = overlapY,
    activeClass = "active:bg-black/10",
    onClick
}: EventPaneProps) {
    return (
        <div className={`cursor-pointer absolute bg-transparent ${activeClass} ${className}`}
            style={{
                left: `${-overlapLeft}px`,
                right: `${-overlapRight}px`,
                top: `${-overlapTop}px`,
                bottom: `${-overlapBottom}px`,
            }}
            onClick={onClick}
        ></div>
    );
}