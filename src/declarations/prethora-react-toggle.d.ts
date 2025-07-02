declare module "@prethora/react-toggle" {
    import { Component, InputHTMLAttributes, ReactNode } from "react";

    export interface ToggleIcons {
        checked?: ReactNode;
        unchecked?: ReactNode;
    }

    export interface ToggleProps extends InputHTMLAttributes<HTMLInputElement> {
        "aria-labelledby"?: string;
        "aria-label"?: string;
        icons?: boolean | ToggleIcons;
    }

    export default class Toggle extends Component<ToggleProps> { }
}
