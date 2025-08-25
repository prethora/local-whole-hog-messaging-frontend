import { TrailerRecord } from "../../../services/sync.types";
import { serviceSync } from "../../../services/sync.service";
import TextEllipsis from "../../commons/TextEllipsis";
import EventPane from "../../commons/EventPane";
import AsyncImage from "../../commons/AsyncImage";
import NoImage from "../../commons/NoImage";

export type UnitListItemProps = {
    trailer: TrailerRecord;
    onClick?: () => void;
}

export default function UnitListItem({ trailer, onClick }: UnitListItemProps) {
    const featuredImageUrl = serviceSync.getFeaturedImageUrl(trailer);

    const formatPrice = (price: string) => {
        const num = parseFloat(price);
        if (isNaN(num)) return '(unknown)';
        return `${num.toFixed(2)}`;
    };

    const priceDisplay = (() => {
        if (trailer.sale_price) {
            return `ON SALE: ${formatPrice(trailer.sale_price)}`;
        }
        if (trailer.price) {
            return `Price: ${formatPrice(trailer.price)}`;
        }
        return 'Price: (unknown)';
    })();

    return (
        <div className="relative">
            <div className="flex p-[15px] gap-[15px] border-b border-gray-200">
                <div className="w-[96px] h-[96px] shrink-0 bg-white border border-gray-200">
                    {featuredImageUrl && (
                        <AsyncImage
                            relativeUrl={featuredImageUrl}
                            className="w-full h-full object-cover object-center"
                            alt={trailer.title}
                            placeholderClassName="w-full h-full bg-gray-300 animate-pulse"
                        />
                    )}
                    {!featuredImageUrl && <NoImage />}
                </div>
                <div className="flex-grow flex flex-col justify-center gap-[5px]">
                    <TextEllipsis className="text-[14px] font-bold text-gray-800" height={21}>
                        {trailer.title}
                    </TextEllipsis>
                    <div className="flex flex-col gap-[2px] text-[12px] text-gray-600">
                        <span>{priceDisplay}</span>
                        <span>Stock #: {trailer.stock_number || '(unknown)'}</span>
                        <span>VIN: {trailer.vin || '(unknown)'}</span>
                    </div>
                </div>
            </div>
            <EventPane className="hover:bg-gray-400/10" onClick={onClick} overlapAll={0} />
        </div>
    );
}