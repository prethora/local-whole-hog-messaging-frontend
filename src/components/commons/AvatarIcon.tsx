import Icon from "./Icon";

export type AvatarIconProps = {
    size?: number;
}

export default function AvatarIcon({ size = 30 }: AvatarIconProps) {
    return (
        <div className="bg-gray-200 text-gray-500 flex justify-center items-center rounded-full overflow-hidden" style={{ width: `${size}px`, height: `${size}px` }}>
            <Icon className="relative" style={{ top: `${size * (5 / 30)}px` }} name="bxs-user" size={`${size * (33 / 30)}px`} />
        </div>
    );
}