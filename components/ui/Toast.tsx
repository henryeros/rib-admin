"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { IoCheckmarkCircle, IoAlertCircle } from "react-icons/io5";

export type ToastType = "success" | "error";

interface ToastProps {
    message: string;
    type: ToastType;
    isVisible: boolean;
    onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type, isVisible, onClose }) => {
    useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(onClose, 3000);
            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: -20, x: "-50%" }}
                    animate={{ opacity: 1, y: 20, x: "-50%" }}
                    exit={{ opacity: 0, y: -20, x: "-50%" }}
                    className={`fixed top-0 left-1/2 z-[9999] px-6 py-4 rounded-[12px] shadow-lg flex items-center gap-3 min-w-[320px] ${type === "success" ? "bg-[#ECFDF3] text-[#027A48] border border-[#ABEFC6]" : "bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]"
                        }`}
                >
                    {type === "success" ? (
                        <IoCheckmarkCircle size={24} className="text-[#12B76A]" />
                    ) : (
                        <IoAlertCircle size={24} className="text-[#F04438]" />
                    )}
                    <p className="font-medium text-sm">{message}</p>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
