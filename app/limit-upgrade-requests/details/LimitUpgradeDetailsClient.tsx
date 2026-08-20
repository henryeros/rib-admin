'use client'
import React, { useState, useEffect } from 'react';
import AppLayout from "@/layouts/appLayout";
import { Button } from "@/components/ui/Button";
import { IoArrowBack, IoCloseCircleOutline } from "react-icons/io5";
import { FaCheck } from "react-icons/fa6";
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import eyesJinxIcon from '@/assets/icons/eyes-icon.svg';
import downloadIcon from '@/assets/icons/download.svg';

import { Modal } from "@/components/ui/Modal";
import { Toast, ToastType } from "@/components/ui/Toast";
import { apiRequest } from "@/utils/api";
import axios from 'axios';

// ─── Constants ───────────────────────────────────────────────────────────────

const getEnvValue = (key: string, defaultValue: any) => {
    if (typeof window !== 'undefined' && (window as any).config && (window as any).config[key] !== undefined) {
        return (window as any).config[key];
    }
    return process.env[key] || defaultValue;
};

const BASE_URL = getEnvValue('NEXT_PUBLIC_BASE_URL', process.env.NEXT_PUBLIC_BASE_URL);

const StatusEnum: Record<number, string> = {
    1: 'Initiated',
    2: 'Pending',
    3: 'Approved',
    4: 'Declined',
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface RequestData {
    id: number | string;
    accountNumber: string;
    bankCustomerId?: string;
    customerId?: string;
    customerIdentifier?: string;
    firstname?: string;
    lastname?: string;
    fullName?: string;
    requestedDate?: string;
    createdDate?: string;
    status: number | string;
    modifiedBy?: string | null;
    rejectionReason?: string | null;
    additionalRejectionReason?: string | null;
    modifiedDate?: string;
    cummulativeTransactionLimit?: number;
    singleTransactionLimit?: number;
    sourceTable?: string | null;
}

interface CustomerInfo {
    customerId: string | null;
    userName?: string;
    fullName: string;
    firstName: string;
    lastName: string;
    middleName: string;
    bvn: string;
    email: string;
    phoneNumber1: string;
    status: string;
    dateOfBirth?: string;
    gender?: string;
    addressLine1?: string | null;
    tier?: string;
}

interface CustomerDetails {
    customerId: string;
    fullName: string;
    firstName: string;
    lastName: string;
    middleName: string;
    bvn: string;
    email: string;
    phoneNumber1: string;
    status: string;
}

type TabType = 'Customer Details' | 'Documents';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateRequestId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

function formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    try {
        return new Date(dateStr).toLocaleDateString('en-GB', {
            day: '2-digit', month: '2-digit', year: 'numeric'
        });
    } catch {
        return dateStr;
    }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function LimitUpgradeDetailsClient() {
    const router = useRouter();
    const [requestId, setRequestId] = useState<string | number>(0);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const idParam = params.get('id');
        if (idParam) {
            // Check if it's a number string
            if (!isNaN(Number(idParam))) {
                setRequestId(Number(idParam));
            } else {
                setRequestId(idParam);
            }
        }
    }, []);

    const [request, setRequest] = useState<RequestData | null>(null);
    const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isInfoLoading, setIsInfoLoading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>('Customer Details');
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showDeclineModal, setShowDeclineModal] = useState(false);
    const [userRole, setUserRole] = useState<string>('');
    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
        message: '', type: 'success', isVisible: false,
    });

    const showToast = (message: string, type: ToastType) => {
        setToast({ message, type, isVisible: true });
    };

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                setUserRole(user.roleType || '');
            } catch (e) {
                console.error("Failed to parse user from localStorage", e);
            }
        }
    }, []);

    // Fetch the base request record
    useEffect(() => {
        const fetchRequest = async () => {
            if (!requestId) return;

            // Check if we already have the request data in sessionStorage
            if (typeof window !== 'undefined') {
                const cachedRequest = sessionStorage.getItem('selectedLimitUpgradeRequest');
                if (cachedRequest) {
                    try {
                        const parsedRequest = JSON.parse(cachedRequest);
                        if (parsedRequest.id === requestId) {
                            console.log('Using cached limit upgrade request data from sessionStorage');
                            setRequest(parsedRequest);
                            setIsLoading(false);
                            return;
                        }
                    } catch (e) {
                        console.error('Failed to parse cached request:', e);
                    }
                }
            }

            setIsLoading(true);
            try {
                const response = await apiRequest('LimitUpgrade/requests', {
                    payload: { pageNumber: 0, pageSize: 0 }
                });
                if (response?.isSuccessful && Array.isArray(response.data)) {
                    const found = response.data.find((r: RequestData) => r.id === requestId);
                    setRequest(found ?? null);
                }
            } catch {
                setRequest(null);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRequest();
    }, [requestId]);

    // Fetch customer details if request is loaded
    useEffect(() => {
        const fetchCustomerInfo = async () => {
            if (!request) return;
            const identifier = request.customerIdentifier || request.bankCustomerId;
            if (!identifier) return;

            setIsInfoLoading(true);
            try {
                const response = await apiRequest('AccountUpgrade/get-customer-info', {
                    payload: {
                        cifId: identifier,
                        accountNumber: request.accountNumber,
                        requestID: request.id.toString()
                    }
                });
                if (response?.data?.customerDetails) {
                    setCustomerInfo(response.data.customerDetails);
                } else if (response?.isSuccessful && response.data) {
                    // Fallback for previous structure if applicable
                    setCustomerInfo(response.data);
                }
            } catch (error) {
                console.error("Failed to fetch customer info:", error);
            } finally {
                setIsInfoLoading(false);
            }
        };
        fetchCustomerInfo();
    }, [request]);

    const canAction = request && (request.status === 1 || request.status === 2 || request.status === 'Pending' || request.status === 'Initiated') && userRole !== 'Reviewer' && userRole !== 'Initiator';

    const handleApprove = async () => {
        if (!request) return;
        setIsProcessing(true);
        try {
            const response = await apiRequest('LimitUpgrade/approve-reject', {
                payload: { requestId: request.id.toString(), status: "Approved" }
            });
            if (response?.isSuccessful) {
                showToast('Limit upgrade approved successfully', 'success');
                setShowApproveModal(false);
                setTimeout(() => router.push('/limit-upgrade-requests'), 1500);
            } else {
                showToast(response?.description || 'Approval failed', 'error');
            }
        } catch (error: any) {
            showToast(error?.response?.data?.description || 'An error occurred during approval', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDecline = async () => {
        if (!request) return;
        setIsProcessing(true);
        try {
            // Using logic from prompt: payload { "requestId": "string", "status": "string" }
            const response = await apiRequest('LimitUpgrade/approve-reject', {
                payload: {
                    requestId: request.id.toString(),
                    status: "Declined",
                }
            });
            if (response?.isSuccessful) {
                showToast('Request declined successfully', 'success');
                setShowDeclineModal(false);
                setTimeout(() => router.push('/limit-upgrade-requests'), 1500);
            } else {
                showToast(response?.description || 'Decline action failed', 'error');
            }
        } catch (error: any) {
            showToast(error?.response?.data?.description || 'An error occurred while declining', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const statusColorMap: Record<string, string> = {
        'Approved': 'bg-[#ECFDF3] text-[#079455]',
        'Declined': 'bg-[#FEF3F2] text-[#F04438]',
        'Pending': 'bg-[#FFFCF5] text-[#F79009]',
        'Initiated': 'bg-[#EEF2F6] text-[#697586]',
    };

    if (isLoading) {
        return (
            <AppLayout>
                <div className="flex justify-center items-center h-[calc(100vh-100px)]">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
                </div>
            </AppLayout>
        );
    }

    if (!request) {
        return (
            <AppLayout>
                <div className="flex flex-col justify-center items-center h-[calc(100vh-100px)] gap-4">
                    <p className="text-[#344054] text-lg">Request not found.</p>
                    <Link href="/limit-upgrade-requests" className="text-blue-600 underline">Back to Requests</Link>
                </div>
            </AppLayout>
        );
    }

    const statusLabel = typeof request.status === 'number'
        ? (StatusEnum[request.status] ?? 'Unknown')
        : request.status;

    const formatCurrency = (amount?: number) => {
        if (amount === undefined || amount === null) return '—';
        return new Intl.NumberFormat('en-NG', {
            style: 'currency',
            currency: 'NGN',
        }).format(amount);
    };

    const tabs: TabType[] = ['Customer Details'];

    return (
        <AppLayout>
            <Toast
                message={toast.message}
                type={toast.type}
                isVisible={toast.isVisible}
                onClose={() => setToast(prev => ({ ...prev, isVisible: false }))}
            />
            <div className="p-6 space-y-6">
                {/* Back */}
                <div className="flex items-center gap-2 mb-4">
                    <Link href="/limit-upgrade-requests" className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                        <IoArrowBack size={24} className="text-[#697586]" />
                    </Link>
                    <span className="text-[#697586] font-medium">Back to Requests</span>
                </div>

                {/* Header Card */}
                <div className='bg-[#F8FAFC] border border-[#E3E8EF] rounded-[16px] p-6'>
                    <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-6'>
                        <div className='flex flex-row items-center gap-8'>
                            <div>
                                <p className='text-[#344054] text-base font-normal'>Request ID</p>
                                <p className='text-[#101828] text-[18px] font-medium mt-1'>#{request.id}</p>
                            </div>
                            <div>
                                <p className='text-[#344054] text-base font-normal'>Single Transaction Limit</p>
                                <p className='text-[18px] font-medium mt-1 text-blue-600'>{formatCurrency(request.singleTransactionLimit)}</p>
                            </div>
                            <div>
                                <p className='text-[#344054] text-base font-normal'>Cumulative Transaction Limit</p>
                                <p className='text-[18px] font-medium mt-1 text-blue-600'>{formatCurrency(request.cummulativeTransactionLimit)}</p>
                            </div>
                        </div>

                        {canAction && (
                            <div className='flex flex-row items-center gap-4'>
                                <button
                                    onClick={() => setShowDeclineModal(true)}
                                    className='flex flex-row items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors'
                                    disabled={isProcessing}
                                >
                                    <IoCloseCircleOutline size={20} className='text-[#F04438]' />
                                    <p className='text-[#F04438] text-base font-medium'>Decline Request</p>
                                </button>
                                <Button
                                    onClick={() => setShowApproveModal(true)}
                                    className="w-auto! px-6 flex items-center gap-2"
                                    isLoading={isProcessing}
                                >
                                    <FaCheck size={16} />
                                    <p>Approve Request</p>
                                </Button>
                            </div>
                        )}
                    </div>

                    <Modal
                        isOpen={showApproveModal}
                        onClose={() => !isProcessing && setShowApproveModal(false)}
                        title="Approve Request"
                    >
                        <div className="space-y-6">
                            <p className="text-[#344054] text-base">
                                Are you sure you want to approve this request?
                            </p>
                            <div className="flex items-center gap-4">
                                <Button
                                    variant="secondary"
                                    className="w-full"
                                    onClick={() => setShowApproveModal(false)}
                                    disabled={isProcessing}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    className="w-full"
                                    onClick={handleApprove}
                                    isLoading={isProcessing}
                                    disabled={isProcessing}
                                >
                                    Approve
                                </Button>
                            </div>
                        </div>
                    </Modal>

                    <Modal
                        isOpen={showDeclineModal}
                        onClose={() => !isProcessing && setShowDeclineModal(false)}
                        title="Decline Request"
                    >
                        <div className="space-y-6">
                            <p className="text-[#344054] text-base">
                                Are you sure you want to decline this request?
                            </p>
                            <div className="flex items-center gap-4">
                                <Button
                                    variant="secondary"
                                    className="w-full"
                                    onClick={() => setShowDeclineModal(false)}
                                    disabled={isProcessing}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    className="w-full bg-[#f04438]! hover:bg-[#d93025]! text-white! border-none"
                                    onClick={handleDecline}
                                    isLoading={isProcessing}
                                    disabled={isProcessing}
                                >
                                    Decline
                                </Button>
                            </div>
                        </div>
                    </Modal>

                    <div className='grid grid-cols-2 lg:grid-cols-4 gap-6 mt-8 pt-6 border-t border-[#E3E8EF]'>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>First Name</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>{request.firstname || '—'}</p>
                        </div>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Last Name</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>{request.lastname || '—'}</p>
                        </div>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Request Date</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>
                                {request.requestedDate || request.createdDate ? new Date(request.requestedDate || request.createdDate!).toLocaleString('en-GB', {
                                    day: '2-digit', month: '2-digit', year: 'numeric',
                                    hour: '2-digit', minute: '2-digit'
                                }) : '—'}
                            </p>
                        </div>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Account Number</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>{request.accountNumber || '—'}</p>
                        </div>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Status</p>
                            <span className={`inline-flex items-center px-3 py-1 mt-1 rounded-[16px] text-[14px] font-medium ${statusColorMap[statusLabel] ?? 'bg-gray-100 text-gray-600'}`}>
                                {statusLabel}
                            </span>
                        </div>
                    </div>

                    {/* Rejection reason block */}
                    {request.status === 4 && request.rejectionReason && (
                        <div className='mt-6 pt-6 border-t border-[#E3E8EF]'>
                            <p className='text-base text-[#344054] font-normal'>Rejection Reason</p>
                            <p className='text-[#101828] text-[16px] font-medium mt-1'>{request.rejectionReason}</p>
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className='flex flex-row w-full border-b-4 border-[#EEF2F6] gap-8 overflow-x-auto'>
                    {tabs.map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`pb-3 text-[16px] lg:text-[18px] cursor-pointer font-medium transition-colors whitespace-nowrap ${activeTab === tab
                                ? 'text-[#101828] border-b-4 border-[#FFCD34]'
                                : 'text-[#667085] hover:text-[#101828]'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className='bg-[#F8FAFC] border border-[#E3E8EF] rounded-[16px] py-6 px-6 min-h-[300px]'>
                    {activeTab === 'Customer Details' && (
                        <>
                            {isInfoLoading ? (
                                <div className="flex justify-center items-center py-20">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                                </div>
                            ) : customerInfo ? (
                                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>Full Name</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.fullName || `${customerInfo.firstName} ${customerInfo.lastName}` || '—'}</p>
                                    </div>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>UserName</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.userName || '—'}</p>
                                    </div>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>Email Address</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.email || '—'}</p>
                                    </div>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>Phone Number</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.phoneNumber1 || '—'}</p>
                                    </div>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>BVN</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.bvn || '—'}</p>
                                    </div>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>Customer ID</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.customerId || '—'}</p>
                                    </div>
                                    <div>
                                        <p className='text-base text-[#344054] font-normal'>Status</p>
                                        <p className='text-[#101828] text-[18px] font-medium mt-1'>{customerInfo.status || '—'}</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-[#667085] text-base py-8 text-center italic">Failed to load customer details.</p>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
