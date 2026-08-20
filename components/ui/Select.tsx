import React from "react";
import { FaChevronDown } from "react-icons/fa6";

interface Option {
    value: string;
    label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    options: Option[];
    placeholder?: string;
}

export const Select: React.FC<SelectProps> = ({
    label,
    id,
    className = "",
    options,
    placeholder = "Select...",
    ...props
}) => {
    return (
        <div className="flex flex-col gap-2 w-full">
            {label && (
                <label htmlFor={id} className="text-sm font-medium text-[#344054]">
                    {label}
                </label>
            )}
            <div className="relative">
                <select
                    id={id}
                    className={`bg-[#EEF2F6] appearance-none rounded-[8px] py-4 pl-4 pr-10 w-full outline-none transition-all text-[#101828] placeholder:text-[#667085] cursor-pointer ${className}`}
                    {...props}
                    defaultValue=""
                >
                    <option value="" disabled hidden>
                        {placeholder}
                    </option>
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-[#667085]">
                    <FaChevronDown size={14} />
                </div>
            </div>
        </div>
    );
};
