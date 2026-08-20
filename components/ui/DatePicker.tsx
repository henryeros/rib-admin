import React from "react";
import Image from "next/image";
import datepickerIcon from '@/assets/icons/account-upgrade-icons/datepicker-icons.svg';

interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({ label, id, className = "", ...props }) => {
    return (
        <div className="flex flex-col gap-2 w-full">
            {label && (
                <label htmlFor={id} className="text-sm font-medium text-[#344054]">
                    {label}
                </label>
            )}
            <div className="relative flex items-center">
                <input
                    type="date"
                    id={id}
                    className={`bg-[#EEF2F6] rounded-[8px] py-4 pl-4 pr-12 w-full outline-none transition-all text-[#101828] placeholder:text-[#667085] uppercase appearance-none ${className} [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-4 [&::-webkit-calendar-picker-indicator]:w-6 [&::-webkit-calendar-picker-indicator]:h-6 [&::-webkit-calendar-picker-indicator]:cursor-pointer`}
                    {...props}
                />
                <div className="absolute right-4 pointer-events-none">
                    <Image src={datepickerIcon} alt="Date Picker" width={20} height={20} />
                </div>
            </div>
        </div>
    );
};
