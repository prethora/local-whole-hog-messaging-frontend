import { useAtom } from "jotai";
import { atomStore, serviceSync } from "../../services/sync.service";
import PanelSlideUp from "../commons/PanelSlideUp";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../commons/Icon";
import EventPane from "../commons/EventPane";
import { TrailerRecord } from "../../services/sync.types";
import CustomSelect from "../commons/CustomSelect";
import CustomMultiSelect from "../commons/CustomMultiSelect";
import PhotoManagerPreview from "./CreateEditUnitPopup/PhotoManagerPreview";

const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
    <div className="px-4 pt-6 pb-2 text-sm font-bold text-gray-500 bg-gray-100 border-t border-b border-gray-200">{title}</div>
);

const FormField: React.FC<{ label: string; children: React.ReactNode; description?: string }> = ({ label, children, description }) => (
    <div className="px-4 pt-3 pb-[20px] border-b border-gray-200">
        <label className="text-xs text-gray-500">{label}</label>
        <div className="mt-1">{children}</div>
        {description && <p className="mt-1 text-xs text-gray-400">{description}</p>}
    </div>
);

const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input
        {...props}
        type="text"
        className="w-full p-2 border border-gray-300 rounded-md bg-white text-sm"
    />
);

const NumericInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input
        {...props}
        type="number"
        inputMode="decimal"
        className={props.className || "w-full p-2 border border-gray-300 rounded-md bg-white text-sm"}
    />
);

const CostInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <div className="relative">
        <div className="absolute top-[1px] inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">$</div>
        <NumericInput {...props} className="w-full p-2 pl-7 border border-gray-300 rounded-md bg-white text-sm" />
    </div>
);

const defaultTrailerState: Omit<TrailerRecord, 'id' | 'timestamp' | 'post_status' | 'content' | 'facebook_marketplace_link' | 'craigslist_marketplace_link'> = {
    title: '',
    location: '',
    status: '',
    condition: 'New',
    trailer_type: [],
    vin: '',
    stock_number: '',
    model_year: '',
    trailer_make: '',
    trailer_make_other: '',
    trailer_model: '',
    color: '',
    cost: '',
    recommended_msrp: '',
    price: '',
    cash_price: '',
    sale_price: '',
    axles: '',
    gvwr: '',
    gawr: '',
    empty_weight: '',
    payload: '',
    length_ft: '',
    length_in: '',
    width_ft: '',
    width_in: '',
    total_height_ft: '',
    total_height_in: '',
    inner_height_ft: '',
    inner_height_in: '',
    description: '',
    photos: [],
    featured_product_image: '',
    display_on_website: '1'
};

export default function CreateEditUnitPopup() {
    const [popupState, setPopupState] = useAtom(serviceSync.atomCreateEditUnitPopupState);
    const [trailers] = useAtom(serviceSync.atomTrailers);
    const [trailerOptions] = useAtom(serviceSync.atomTrailerOptions);
    const [locations] = useAtom(serviceSync.atomLocations);

    const [formState, setFormState] = useState(defaultTrailerState);
    const [initialState, setInitialState] = useState(defaultTrailerState);

    const isEditMode = popupState?.mode === 'edit';
    const isDirty = useMemo(() => JSON.stringify(formState) !== JSON.stringify(initialState), [formState, initialState]);
    const lastPopupStateRef = useRef<any>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (lastPopupStateRef.current !== popupState) {
            if (popupState?.mode === 'create') {
                const prefillData = popupState.prefill || {};
                const cleanedPrefill = Object.fromEntries(
                    Object.entries(prefillData).filter(([_, value]) => value !== null && value !== undefined && value !== '')
                );

                const defaultState = {
                    ...defaultTrailerState,
                    location: locations[0]?.id || '',
                    status: Object.keys(trailerOptions.status)[0] || '',
                };

                const finalState = { ...defaultState, ...cleanedPrefill };
                setFormState(finalState);
                setInitialState(finalState);
                if (scrollRef.current) {
                    scrollRef.current.scrollTop = 0;
                }
            } else if (popupState?.mode === 'edit') {
                const trailerToEdit = trailers.find(t => t.id === popupState.trailerId);
                if (trailerToEdit) {
                    const state = { ...defaultTrailerState, ...trailerToEdit };
                    setFormState(state);
                    setInitialState(state);
                }
                if (scrollRef.current) {
                    scrollRef.current.scrollTop = 0;
                }
            }
        }
        lastPopupStateRef.current = popupState;
    }, [popupState, trailers, locations, trailerOptions]);

    const handleClose = useCallback(() => {
        if (isDirty) {
            atomStore.set(serviceSync.atomConfirmationModalState, {
                title: 'Unsaved Changes',
                message: 'Are you sure? Unsaved changes will be lost.',
                buttons: [
                    { text: 'Cancel', onClick: () => { } },
                    { text: 'Discard', onClick: () => setPopupState(null) },
                ]
            });
        } else {
            setPopupState(null);
        }
    }, [isDirty, setPopupState]);

    const handleFieldChange = (field: keyof typeof formState, value: any) => {
        setFormState(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = () => {

        serviceSync.showProcessingPopup({
            caption: isEditMode ? 'Saving unit...' : 'Creating unit...',
            promiseFactory: async () => {
                let success = false;
                if (isEditMode) {
                    const delta: Partial<TrailerRecord> = {};
                    (Object.keys(formState) as Array<keyof typeof formState>).forEach(key => {
                        const formValue = formState[key];
                        const initialValue = initialState[key];

                        if (key === 'photos') {
                            if (JSON.stringify(formValue) !== JSON.stringify(initialValue)) {
                                (delta as any)[key] = formValue;
                            }
                        } else if (formValue !== initialValue) {
                            (delta as any)[key] = formValue;
                        }
                    });

                    const newTitle = `${formState.model_year} ${formState.trailer_make === 'other' ? formState.trailer_make_other : trailerOptions.trailer_make[formState.trailer_make] || ''} ${formState.trailer_model}`.trim();

                    if (newTitle !== initialState.title) {
                        delta.title = newTitle;
                    }


                    if (Object.keys(delta).length === 0) {
                        success = true;
                    } else {
                        success = await serviceSync.updateTrailer(popupState.trailerId, delta);
                    }
                } else {
                    const payload = { ...formState };
                    payload.title = `${payload.model_year} ${payload.trailer_make === 'other' ? payload.trailer_make_other : trailerOptions.trailer_make[payload.trailer_make] || ''} ${payload.trailer_model}`.trim();

                    const newId = await serviceSync.createTrailer({
                        ...payload,
                        content: "",
                        facebook_marketplace_link: "",
                        craigslist_marketplace_link: "",
                        post_status: "publish",
                    });
                    success = !!newId;
                }
                if (!success) {
                    throw new Error(`Failed to ${isEditMode ? 'save' : 'create'} the unit. Retry?`);
                }
            },
            onComplete: () => {
                setPopupState(null);
            }
        });
    };

    const handlePhotoManagerClick = useCallback(() => {
        atomStore.set(serviceSync.atomEditUnitPhotosPopupState, {
            initialState: {
                photos: formState.photos,
                featured_product_image: formState.featured_product_image,
            },
            onDone: (newState) => {
                // Update the formState with the new photo data
                setFormState(prev => ({
                    ...prev,
                    photos: newState.photos,
                    featured_product_image: newState.featured_product_image,
                }));
            },
        });
    }, [formState.photos, formState.featured_product_image]);

    const locationOptions = useMemo(() => {
        const options = Object.fromEntries(locations.map(l => [l.id, l.title]));
        console.log("// LOCATIONS-DEBUG: CreateEditUnitPopup locationOptions memoized", options);
        return options;
    }, [locations]);
    const makeOptions = useMemo(() => ({ '': '-- Please select --', ...trailerOptions.trailer_make, 'other': 'Other' }), [trailerOptions.trailer_make]);

    return (
        <PanelSlideUp open={popupState !== null} isPopup>
            <div className="absolute-frame bg-white flex flex-col">
                <div className="basis-[70px] bg-[#f6f6f6] border-b border-gray-300 flex justify-center items-center font-bold text-gray-700 relative text-[19px]">
                    <span className="relative top-[1px]">{isEditMode ? 'Edit Unit' : 'Create Unit'}</span>
                    <div className="absolute-frame flex items-center justify-end pr-[6vw]">
                        <div className="relative">
                            <Icon className="relative top-[2px]" name="bx-x" size="32px" />
                            <EventPane overlapX={7} overlapY={7} onClick={handleClose} />
                        </div>
                    </div>
                </div>
                <div className="flex-grow relative">
                    <div ref={scrollRef} className="absolute-frame overflow-y-auto pb-[80px]">
                        <div className="p-4">
                            <PhotoManagerPreview
                                photos={formState.photos}
                                featuredImageId={formState.featured_product_image}
                                onClick={handlePhotoManagerClick}
                            />
                        </div>

                        <SectionHeader title="GENERAL INFORMATION" />
                        <FormField label="Location">
                            <CustomSelect value={formState.location} onChange={(v) => handleFieldChange('location', v)} options={locationOptions} popupTitle="Select Location" />
                        </FormField>
                        <FormField label="Status">
                            <CustomSelect value={formState.status} onChange={(v) => handleFieldChange('status', v)} options={trailerOptions.status} popupTitle="Select Status" />
                        </FormField>
                        <FormField label="Condition">
                            <CustomSelect value={formState.condition} onChange={(v) => handleFieldChange('condition', v)} options={{ 'New': 'New', 'Used': 'Used' }} popupTitle="Select Condition" />
                        </FormField>
                        <FormField label="Trailer Type">
                            <CustomMultiSelect value={formState.trailer_type} onChange={(v) => handleFieldChange('trailer_type', v)} options={trailerOptions.trailer_type} popupTitle="Select Trailer Types" />
                        </FormField>
                        <FormField label="VIN">
                            <TextInput value={formState.vin} onChange={(e) => handleFieldChange('vin', e.target.value)} />
                        </FormField>
                        <FormField label="Stock Number">
                            <TextInput value={formState.stock_number} onChange={(e) => handleFieldChange('stock_number', e.target.value)} />
                        </FormField>
                        <FormField label="Year">
                            <NumericInput value={formState.model_year} onChange={(e) => handleFieldChange('model_year', e.target.value)} />
                        </FormField>
                        <FormField label="Make">
                            <CustomSelect value={formState.trailer_make} onChange={(v) => handleFieldChange('trailer_make', v)} options={makeOptions} popupTitle="Select Make" />
                        </FormField>
                        {formState.trailer_make === 'other' && (
                            <FormField label="Other Make">
                                <TextInput value={formState.trailer_make_other} onChange={(e) => handleFieldChange('trailer_make_other', e.target.value)} placeholder="Enter make" />
                            </FormField>
                        )}
                        <FormField label="Model">
                            <TextInput value={formState.trailer_model} onChange={(e) => handleFieldChange('trailer_model', e.target.value)} />
                        </FormField>
                        <FormField label="Color">
                            <TextInput value={formState.color} onChange={(e) => handleFieldChange('color', e.target.value)} />
                        </FormField>

                        <SectionHeader title="COST" />
                        <FormField label="Cost" description="Dealer cost">
                            <CostInput value={formState.cost} onChange={(e) => handleFieldChange('cost', e.target.value)} />
                        </FormField>
                        <FormField label="Rec. MSRP" description="MFG recommended">
                            <CostInput value={formState.recommended_msrp} onChange={(e) => handleFieldChange('recommended_msrp', e.target.value)} />
                        </FormField>
                        <FormField label="Price" description="Customer price">
                            <CostInput value={formState.price} onChange={(e) => handleFieldChange('price', e.target.value)} />
                        </FormField>
                        <FormField label="Cash Price" description="Cash price">
                            <CostInput value={formState.cash_price} onChange={(e) => handleFieldChange('cash_price', e.target.value)} />
                        </FormField>
                        <FormField label="Sale Price" description="On sale price">
                            <CostInput value={formState.sale_price} onChange={(e) => handleFieldChange('sale_price', e.target.value)} />
                        </FormField>

                        <SectionHeader title="SPECIFICATIONS" />
                        <FormField label="Axles"><NumericInput value={formState.axles} onChange={(e) => handleFieldChange('axles', e.target.value)} /></FormField>
                        <FormField label="GVWR"><TextInput value={formState.gvwr} onChange={(e) => handleFieldChange('gvwr', e.target.value)} /></FormField>
                        <FormField label="GAWR"><TextInput value={formState.gawr} onChange={(e) => handleFieldChange('gawr', e.target.value)} /></FormField>
                        <FormField label="Empty Weight"><NumericInput value={formState.empty_weight} onChange={(e) => handleFieldChange('empty_weight', e.target.value)} /></FormField>
                        <FormField label="Payload" description="Payload GVWR - Empty Weight"><NumericInput value={formState.payload} onChange={(e) => handleFieldChange('payload', e.target.value)} /></FormField>
                        <FormField label="Length (FT)"><NumericInput value={formState.length_ft} onChange={(e) => handleFieldChange('length_ft', e.target.value)} /></FormField>
                        <FormField label="Length (IN)"><NumericInput value={formState.length_in} onChange={(e) => handleFieldChange('length_in', e.target.value)} /></FormField>
                        <FormField label="Width (FT)"><NumericInput value={formState.width_ft} onChange={(e) => handleFieldChange('width_ft', e.target.value)} /></FormField>
                        <FormField label="Width (IN)"><NumericInput value={formState.width_in} onChange={(e) => handleFieldChange('width_in', e.target.value)} /></FormField>
                        <FormField label="Total Height (FT)"><NumericInput value={formState.total_height_ft} onChange={(e) => handleFieldChange('total_height_ft', e.target.value)} /></FormField>
                        <FormField label="Total Height (IN)"><NumericInput value={formState.total_height_in} onChange={(e) => handleFieldChange('total_height_in', e.target.value)} /></FormField>
                        <FormField label="Inner Height (FT)"><NumericInput value={formState.inner_height_ft} onChange={(e) => handleFieldChange('inner_height_ft', e.target.value)} /></FormField>
                        <FormField label="Inner Height (IN)"><NumericInput value={formState.inner_height_in} onChange={(e) => handleFieldChange('inner_height_in', e.target.value)} /></FormField>

                        <SectionHeader title="MARKETING" />
                        <FormField label="Description">
                            <textarea
                                value={formState.description}
                                onChange={(e) => handleFieldChange('description', e.target.value)}
                                rows={6}
                                className="w-full p-2 border border-gray-300 rounded-md bg-white text-sm resize-y"
                            />
                        </FormField>
                        <FormField label="Display on Web">
                            <CustomSelect value={formState.display_on_website} onChange={(v) => handleFieldChange('display_on_website', v)} options={{ '1': 'Yes', '0': 'No' }} popupTitle="Display on Web?" />
                        </FormField>
                    </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200">
                    <button
                        onClick={handleSave}
                        className="w-full py-3 text-white font-bold rounded-md bg-[#caa24e] active:bg-[#8b6f32] disabled:bg-gray-400"
                    >
                        {isEditMode ? 'Save' : 'Create'}
                    </button>
                </div>
            </div>
        </PanelSlideUp>
    );
}