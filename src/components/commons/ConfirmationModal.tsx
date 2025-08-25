import { useAtom } from "jotai";
import { serviceSync } from "../../services/sync.service";
import { s } from "../../lib/styler";

export default function ConfirmationModal() {
    const [modalState, setModalState] = useAtom(serviceSync.atomConfirmationModalState);

    if (!modalState) {
        return null;
    }

    const handleButtonClick = (onClick: () => void) => {
        onClick();
        setModalState(null);
    };

    return (
        <div className="absolute-frame z-30 flex items-center justify-center bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-[85%] max-w-sm p-6">
                <h3 className="text-lg font-bold text-gray-800">{modalState.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{modalState.message}</p>
                <div className="mt-6 flex justify-end gap-3">
                    {modalState.buttons.map((button, index) => (
                        <button
                            key={index}
                            onClick={() => handleButtonClick(button.onClick)}
                            className={s(
                                'px-4 py-2 rounded-md text-sm font-medium',
                                {},
                                [['bg-[#caa24e] text-white active:bg-[#8b6f32]', 'bg-gray-200 text-gray-700 active:bg-gray-300', index === modalState.buttons.length - 1]]
                            )}
                        >
                            {button.text}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}