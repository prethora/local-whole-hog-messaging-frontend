import noImageSrc from "../../assets/no-image.svg";

export type NoImageProps = {
    widthClassname?: string;
}

export default function NoImage({ widthClassname = "w-[30px]" }: NoImageProps) {
    return (
        <div className="w-full h-full bg-gray-200 flex justify-center items-center">
            <img className={`${widthClassname} opacity-40`} src={noImageSrc} />
        </div>
    );
}