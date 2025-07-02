export type MessagingThreadFailedActionMenuAction = "Retry" | "Delete";
export type MessagingThreadFailedActionMenuAtom = {
    cb?: (action: MessagingThreadFailedActionMenuAction) => void;
};

