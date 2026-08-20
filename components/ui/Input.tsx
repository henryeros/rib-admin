import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}

export const Input: React.FC<InputProps & { leftIcon?: React.ReactNode; rightIcon?: React.ReactNode }> = ({ label, id, className = "", leftIcon, rightIcon, ...props }) => {
    return (
        <div className="flex flex-col gap-2 w-full">
            {label && (
                <label htmlFor={id} className="text-sm font-medium text-[#344054]">
                    {label}
                </label>
            )}
            <div className="relative flex items-center">
                {leftIcon && (
                    <div className="absolute left-3 text-[#667085]">
                        {leftIcon}
                    </div>
                )}
                <input
                    id={id}
                    className={`bg-[#EEF2F6] rounded-[8px] py-4 ${leftIcon ? "pl-10" : "px-4"} ${rightIcon ? "pr-10" : "px-4"} w-full outline-none transition-all text-[#101828] placeholder:text-[#667085] ${className}`}
                    {...props}
                />
                {rightIcon && (
                    <div className="absolute right-3 text-[#667085]">
                        {rightIcon}
                    </div>
                )}
            </div>
        </div>
    );
};



