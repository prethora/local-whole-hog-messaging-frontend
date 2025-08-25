import Icon from "../../commons/Icon";

export default function UnitListEmpty() {
    return (
        <div className="flex flex-col items-center text-gray-400 h-full pt-[80px]">
            <Icon name="bxs-truck" size="48px" />
            <span className="mt-2 text-lg">No Units Found</span>
        </div>
    );
}