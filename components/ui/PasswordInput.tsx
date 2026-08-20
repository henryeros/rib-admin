"use client";

import React, { useState } from "react";
import { IoEyeOutline, IoEyeOffOutline } from "react-icons/io5";

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
    label,
    id,
    className = "",
    ...props
}) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="flex flex-col gap-2 w-full">
            <label htmlFor={id} className="text-sm font-medium text-[#344054]">
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={showPassword ? "text" : "password"}
                    className={`bg-[#EEF2F6] rounded-[8px] py-4 px-4 pr-12 w-full outline-none transition-all text-[#101828] placeholder:text-[#667085] ${className}`}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] transition-colors"
                >
                    {showPassword ? <IoEyeOffOutline size={20} /> : <IoEyeOutline size={20} />}
                </button>
            </div>
        </div>
    );
};
