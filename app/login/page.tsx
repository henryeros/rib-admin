"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import LoginCoverImage from "@/assets/images/login-cover.png";
import Logo from "@/assets/images/logo.svg";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Toast, ToastType } from "@/components/ui/Toast";
import CopyrightImage from "@/assets/icons/copyright-image.svg";
import LockedIcon from "@/assets/icons/locked-icon.svg";
import { apiRequest } from "@/utils/api";

export default function Login() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
        message: "",
        type: "success",
        isVisible: false,
    });

    const showToast = (message: string, type: ToastType) => {
        setToast({ message, type, isVisible: true });
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!email || !password) {
            showToast("Please fill in all fields", "error");
            return;
        }

        setIsLoading(true);

        try {
            const data = await apiRequest('Auth/login', {
                payload: { email, password },
                skipAuth: true
            });

            if (data.isSuccessful) {
                showToast("Login successful! Redirecting...", "success");

                // Store user profile and token
                localStorage.setItem("user", JSON.stringify(data.data));
                localStorage.setItem("token", data.data.token);

                setTimeout(() => {
                    router.push("/account-upgrade-requests");
                }, 1500);
            } else {
                setIsLoading(false);
                showToast(data.description || "Invalid credentials. Please check your email and password", "error");
            }
        } catch (error: any) {
            setIsLoading(false);
            const errorMessage = error.response?.data?.description || "An error occurred during login";
            showToast(errorMessage, "error");
        }
    };

    return (
        <div className="flex min-h-screen w-full lg:flex-row flex-col overflow-hidden font-sans">
            <Toast
                message={toast.message}
                type={toast.type}
                isVisible={toast.isVisible}
                onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))}
            />

            {/* Left Side: Cover Image */}
            <motion.div
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="lg:w-[50%] w-full relative h-[400px] lg:h-screen"
            >
                <Image
                    src={LoginCoverImage}
                    alt="Login Cover"
                    fill
                    className="object-cover"
                    priority
                />
                <div className="absolute inset-0 bg-[#002244]/40 flex flex-col justify-end p-12 text-white">
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5, duration: 0.8 }}
                    >
                        <p className="text-[#FFFFFF] text-[32px] font-bold">Welcome to Tatum Admin</p>
                        <p className="text-[#FFCD34] text-[24px] font-medium italic my-6">Secure . Centralized . Efficient</p>
                        <p className="text-[#FFFFFF] text-[24px] font-normal">Securely manage accounts, transactions, and internal operations. Everything you need to run the bank efficiently is at your fingertips.</p>
                        <div className="flex items-center gap-2 flex-row my-18">
                            <Image src={CopyrightImage} alt="" />
                            <p className="text-[#CDD5DF] font-medium text-[18px]">2026 Tatum Bank Limited</p>
                        </div>

                    </motion.div>
                </div>
            </motion.div>

            {/* Right Side: Login Form */}
            <motion.div
                initial={{ x: 100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="lg:w-[50%] w-full  p-18 bg-white"
            >
                <div className="max-w-[480px] w-full">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.3, duration: 0.5 }}
                        className="mb-10"
                    >
                        <Image src={Logo} alt="Logo" width={140} height={40} className="mb-8" />
                        <h2 className="text-[#101828] font-bold lg:text-[32px] text-[24px] mb-2 mt-8">Admin Portal Access</h2>
                        <p className="text-[#667085] lg:text-lg text-base">Enter your credentials to manage retail banking operations</p>
                    </motion.div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.4, duration: 0.5 }}
                        >
                            <Input
                                id="email"
                                label="Email"
                                type="email"
                                placeholder="Enter email address"
                                value={email}

                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </motion.div>

                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                            className="mt-2"
                        >
                            <PasswordInput
                                id="password"
                                label="Password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </motion.div>
                        <div className="flex flex-row gap-4 bg-[#F8FAFC] p-3 rounded-[8px]">
                            <Image src={LockedIcon} alt="" />
                            <p className="text-[#344054] lg:text-[16px] text-[14px] font-normal"><span className="font-medium">Authorized Personnel Only:</span> This is a secure internal system for authorized Tatum Bank personnel only. Unauthorized access is prohibited and monitored.</p>
                        </div>

                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.6, duration: 0.5 }}
                        >
                            <Button type="submit" isLoading={isLoading}>
                                Sign In
                            </Button>
                        </motion.div>


                    </form>
                </div>
            </motion.div>
        </div>
    );
}