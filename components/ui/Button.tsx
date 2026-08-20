import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    isLoading?: boolean;
    variant?: "primary" | "secondary";
}

export const Button: React.FC<ButtonProps> = ({
    children,
    isLoading,
    variant = "primary",
    className = "",
    disabled,
    ...props
}) => {
    const baseStyles = "w-full py-4 px-4 rounded-[8px] font-bold lg:text-base text-[14px] transition-all duration-200 flex items-center justify-center min-h-[56px]";
    const variants = {
        primary: "bg-[#FFCD34] text-[#002244] hover:bg-[#ffdb66] active:scale-[0.98]",
        secondary: "bg-[#EEF2F6] text-[#344054] hover:bg-[#e0e7ee] active:scale-[0.98]",
    };

    return (
        <button
            className={`${baseStyles} ${variants[variant]} ${className} ${disabled || isLoading ? "opacity-70 cursor-not-allowed" : ""
                }`}
            disabled={disabled || isLoading}
            {...props}
        >

            {isLoading ? <span className="loader"></span> : children}
        </button>
    );
};
