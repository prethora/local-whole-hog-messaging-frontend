export type SelectListPopupState = {
    title: string;
    options: { [id: string]: string }; // key: value, value: display text
    selectedId?: string; // Optional: for highlighting the current selection
    onSelect: (selectedId: string) => void;
};

export type ConfirmationModalState = {
    title: string;
    message: string;
    buttons: {
        text: string;
        onClick: () => void;
    }[];
};

export type ProcessingPopupState<T = void> = {
    caption: string;
    promiseFactory: () => Promise<T>;
    onComplete?: (result: T) => void;
    onCancel?: () => void;
    defaultErrorMessage?: string;
};