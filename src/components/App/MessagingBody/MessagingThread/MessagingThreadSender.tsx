import { useCallback, useEffect, useRef, useState } from "react";
import { useSingleEffect } from "../../../../lib/hooks/SingleEffect.hook";
import Icon from "../../../commons/Icon";
import { libMisc } from "../../../../lib/misc";
import { s } from "../../../../lib/styler";
import { serviceSync } from "../../../../services/sync.service";
import AttachmentMenu from "./MessagingThreadSender/AttachmentMenu";
import AttachedUnitPreview from "./MessagingThreadSender/AttachedUnitPreview";
import { getImageBlobs } from "../../../../lib/image-picker";

export type MessagingThreadSenderProps = {
    initialText: string;
    initialImageBlobIds: number[];
    initialAttachedUnitId: string;
    onTextAreaLineCountChange?: (count: number) => void;
};

export default function MessagingThreadSender({
    initialText,
    initialImageBlobIds,
    initialAttachedUnitId,
    onTextAreaLineCountChange,
}: MessagingThreadSenderProps) {
    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const [text, setText] = useState(initialText);
    const [imageBlobIds, setImageBlobIds] = useState<number[]>(initialImageBlobIds);
    const [isAttachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
    const [attachedUnitId, setAttachedUnitId] = useState<string>(initialAttachedUnitId);
    const disabled = text.trim() === "" && imageBlobIds.length === 0 && !attachedUnitId;

    useSingleEffect(() => {
        if (!libMisc.isMobileApp()) {
            textAreaRef.current?.focus();
        }
    });

    const sendClickHandler = useCallback(async () => {
        if (disabled) {
            return;
        }

        let messageToSend = text;
        if (attachedUnitId) {
            const unitPrefix = `[unit:${attachedUnitId}]\n\n`;
            messageToSend = unitPrefix + text;
        }

        if (messageToSend.trim() !== "") {
            await serviceSync.sendMessage(messageToSend);
        }

        for (const id of imageBlobIds) {
            const draftMediaBlob = serviceSync.getDraftMediaBlob(id);
            if (draftMediaBlob) {
                const { blob, ext } = draftMediaBlob;
                await serviceSync.sendMessage({
                    blob,
                    ext
                });
                await serviceSync.removeDraftMediaBlob(id);
            }
        }

        setText("");
        setImageBlobIds([]);
        setAttachedUnitId("");
        serviceSync.updateDraft("", [], "");
    }, [text, disabled, imageBlobIds, attachedUnitId]);

    const onKeyDownHandler = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const isEnter = e.key === "Enter";
        const isCmdOrCtrl = libMisc.isMac ? e.metaKey : e.ctrlKey;

        if (isEnter && isCmdOrCtrl) {
            e.preventDefault();
            sendClickHandler();
        }
    };

    const handleImageAddClick = useCallback(async () => {
        const blobs = await getImageBlobs({ multi: true });
        if (!blobs) return;

        const blobIds: number[] = [];
        for (const blob of blobs) {
            const ext = blob.type.split("/")[1] || "jpg";
            const id = await serviceSync.addDraftMediaBlob(blob, ext);
            blobIds.push(id);
        }

        const newImageBlobIds = [...imageBlobIds, ...blobIds];
        setImageBlobIds(newImageBlobIds);
        await serviceSync.updateDraft(text, newImageBlobIds, attachedUnitId);

        if (!libMisc.isMobileApp()) {
            textAreaRef.current?.focus();
        }
    }, [text, imageBlobIds, attachedUnitId]);

    const handleAttachUnitClick = useCallback(() => {
        serviceSync.openUnitSelectionPanel((trailerId) => {
            setAttachedUnitId(trailerId);
            serviceSync.updateDraft(text, imageBlobIds, trailerId);
        });
    }, [text, imageBlobIds]);

    const handleRemoveImageClick = useCallback(async (index: number) => {
        await serviceSync.removeDraftMediaBlob(imageBlobIds[index]);
        imageBlobIds.splice(index, 1);
        const newImageBlobIds = [...imageBlobIds];
        setImageBlobIds(newImageBlobIds);
        await serviceSync.updateDraft(text, newImageBlobIds, attachedUnitId);
        if (!libMisc.isMobileApp()) {
            textAreaRef.current?.focus();
        }
    }, [text, imageBlobIds, attachedUnitId]);

    return (
        <div className={`h-full flex pl-[20px] pr-[10px] py-[20px] relative`}>
            <AttachmentMenu
                open={isAttachmentMenuOpen}
                onClose={() => setAttachmentMenuOpen(false)}
                onAttachImage={() => {
                    handleImageAddClick();
                    setAttachmentMenuOpen(false);
                }}
                onAttachUnit={() => {
                    handleAttachUnitClick();
                    setAttachmentMenuOpen(false);
                }}
            />
            <div className="absolute top-0 left-0 w-full h-0">
                <div className="absolute bottom-0 left-0 w-full pointer-events-none overflow-y-hidden">
                    <div className={s("w-full bg-black/60 transition-transform duration-100 pointer-events-auto flex flex-col", {}, [
                        ["translate-y-0", "translate-y-full", imageBlobIds.length > 0 || !!attachedUnitId]
                    ])}>
                        {imageBlobIds.length > 0 && (
                            <div className="h-[80px] overflow-x-auto flex">
                                <div className="shrink-0 h-full w-[15px]"></div>
                                <div className="flex flex-nowrap h-full gap-[20px] py-[15px]">
                                    {imageBlobIds.map((id, index) => (
                                        <div key={index} className="shrink-0 h-full basis-[65px] border-[2px] border-white bg-white relative">
                                            <img className="h-full w-full object-cover object-center" src={serviceSync.getDraftMediaBlob(id)?.url} />
                                            <div className="absolute left-0 top-0 w-full h-full bg-black/50 flex justify-center items-center text-white opacity-0 hover:opacity-100 duration-200 cursor-pointer" onClick={() => handleRemoveImageClick(index)}>
                                                <Icon name="bx-x" size="30px" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="shrink-0 h-full w-[15px]"></div>
                            </div>
                        )}
                        {attachedUnitId && (
                            <AttachedUnitPreview
                                trailerId={attachedUnitId}
                                onRemove={() => {
                                    setAttachedUnitId("");
                                    serviceSync.updateDraft(text, imageBlobIds, "");
                                }}
                                hasImageAttachments={imageBlobIds.length > 0}
                            />
                        )}
                    </div>
                </div>
            </div>
            <div className="flex relative items-center pr-[15px] text-gray-500 hover:text-[#caa24d] duration-200 cursor-pointer">
                <Icon name="bx-plus" size="30px" onClick={() => setAttachmentMenuOpen(true)} activeExpandX={11} activeExpandY={9} />
            </div>
            <div className="flex-grow">
                <textarea
                    ref={textAreaRef}
                    className="text-gray-700 px-[16px] py-[10px] md:py-[16px] text-[14px] border border-gray-300 resize-none bg-white rounded-lg w-full h-full outline-none focus:outline-none focus:ring-0"
                    value={text}
                    onChange={(e) => {
                        const count = e.target.value.split("\n").length;
                        onTextAreaLineCountChange?.(count);
                        setText(e.target.value);
                        serviceSync.updateDraft(e.target.value, imageBlobIds, attachedUnitId);
                    }}
                    onKeyDown={onKeyDownHandler}
                />
            </div>
            <div className="flex flex-col justify-end">
                <div
                    className={
                        s("p-[15px] transition-colors duration-200", {}, [
                            ["text-gray-300", "text-gray-500 hover:text-[#caa24d] cursor-pointer", disabled]
                        ])
                    }
                    onClick={sendClickHandler}
                >
                    <Icon disabled={disabled} name="bxs-send" size="30px" activeExpandX={11} activeExpandY={8} />
                </div>
            </div>
        </div>
    );
}