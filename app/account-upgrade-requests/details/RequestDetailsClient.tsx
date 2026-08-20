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

import { ApproveRequestModal } from "@/components/ui/ApproveRequestModal";
import { DeclineRequestModal } from "@/components/ui/DeclineRequestModal";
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
    5: 'FinacleApproved',
};

// Document type labels
const DocumentTypeLabel: Record<number, string> = {
    1: 'National ID Card',
    2: 'Passport',
    3: 'Driver\'s Licence',
    4: 'Utility Bill',
    5: 'Signature',
    6: 'Passport Photograph',
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface RequestData {
    id: number;
    accountNumber: string;
    bankCustomerId: string;
    firstname: string;
    lastname: string;
    requestedTier: string;
    currentTier: string;
    requestedDate: string;
    status: number;
    modifiedBy: string | null;
    rejectionReason: string | null;
    additionalRejectionReason: string | null;
    modifiedDate: string;
}

interface CustomerDetails {
    customerId: string | null;
    fullName: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    bvn: string;
    email: string;
    phoneNumber1: string;
    phoneNumber2: string | null;
    dateOfBirth: string;
    gender: string;
    maritalStatus: string;
    addressLine1: string;
    addressLine2: string | null;
    city: string | null;
    state: string | null;
    lga: string | null;
    status: string;
}

interface AddressInfo {
    id: number;
    bankCustomerId: string;
    accountNumber: string;
    houseNumber: string;
    street: string;
    landmark: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
}

interface DocumentItem {
    id: number;
    documentType: number;
    contentType: string;
    fileName: string;
}

type TabType = 'Customer Details' | 'Address' | 'Employment Information' | 'Next of Kin Information' | 'Documents';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTier(tier: string): string {
    if (tier === 'Tier2') return 'Tier 2 Savings';
    if (tier === 'Tier3') return 'Tier 3 Savings';
    return tier ?? '—';
}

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

export default function RequestDetailsClient() {
    const router = useRouter();
    const [requestId, setRequestId] = useState<number>(0);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const id = Number(params.get('id'));
        setRequestId(id);
    }, []);

    console.log(requestId, 'this is my request id');

    const [request, setRequest] = useState<RequestData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>('Customer Details');
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showDeclineModal, setShowDeclineModal] = useState(false);
    const [userRole, setUserRole] = useState<string>('');
    const [customerInfo, setCustomerInfo] = useState<CustomerDetails | null>(null);
    const [addressInfo, setAddressInfo] = useState<AddressInfo | null>(null);
    const [isInfoLoading, setIsInfoLoading] = useState(false);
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
                const cachedRequest = sessionStorage.getItem('selectedAccountUpgradeRequest');
                if (cachedRequest) {
                    try {
                        const parsedRequest = JSON.parse(cachedRequest);
                        if (parsedRequest.id === requestId) {
                            console.log('Using cached request data from sessionStorage');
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
                const response = await apiRequest('AccountUpgrade/requests', {
                    payload: {}
                });

                console.log(response, 'fetch request response')
                if (response?.isSuccessful && Array.isArray(response.data)) {
                    const found = response.data.find((r: RequestData) => r.id === requestId);
                    console.log(found, 'found')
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

    // Fetch customer and address info if request is loaded
    useEffect(() => {
        const fetchInfo = async () => {
            if (!request) return;
            const cifId = request.bankCustomerId;
            const accountNumber = request.accountNumber;
            if (!cifId) return;

            setIsInfoLoading(true);
            try {
                const response = await apiRequest('AccountUpgrade/get-customer-info', {
                    payload: {
                        cifId,
                        accountNumber,
                        requestID: generateRequestId(),
                    }
                });
                
                // Be more flexible with the success check as some successful responses 
                // might have isSuccessful: false but provide valid data with code: "00"
                const isCodeSuccess = response?.code === '00' || response?.code === 0;
                if ((response?.isSuccessful || isCodeSuccess) && response?.data) {
                    setCustomerInfo(response.data.customerDetails || null);
                    setAddressInfo(response.data.address || null);
                } else if (response?.data && !response?.isSuccessful && !isCodeSuccess) {
                    console.error("API returned data but indicated failure", response?.description);
                    // Fallback: if data exists, try to use it anyway
                    setCustomerInfo(response.data.customerDetails || null);
                    setAddressInfo(response.data.address || null);
                } else if (!response?.isSuccessful && !isCodeSuccess) {
                    console.error("Failed to fetch customer info", response?.description);
                }
            } catch (error) {
                console.error("Failed to fetch customer info:", error);
            } finally {
                setIsInfoLoading(false);
            }
        };
        fetchInfo();
    }, [request]);

    const lowerRole = userRole.toLowerCase();
    const canAction = request && (request.status === 1 || request.status === 2) && lowerRole !== 'reviewer' && lowerRole !== 'initiator';
    const canReview = request && request.status === 1 && lowerRole === 'reviewer';

    const handleReview = async () => {
        if (!request) return;
        setIsProcessing(true);
        try {
            const response = await apiRequest('AccountUpgrade/review', {
                payload: { requestId: request.id }
            });
            if (response?.isSuccessful) {
                showToast('Request reviewed successfully', 'success');
                setTimeout(() => router.push('/account-upgrade-requests'), 1500);
            } else {
                showToast(response?.description || 'Review failed', 'error');
            }
        } catch (error: any) {
            showToast(error?.response?.data?.description || 'An error occurred during review', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleApprove = async () => {
        if (!request) return;
        setIsProcessing(true);
        try {
            const response = await apiRequest('AccountUpgrade/approve-reject', {
                payload: { requestId: request.id, status: 3 }
            });
            if (response?.isSuccessful) {
                showToast('Account upgrade approved successfully', 'success');
                setShowApproveModal(false);
                setTimeout(() => router.push('/account-upgrade-requests'), 1500);
            } else {
                showToast(response?.description || 'Approval failed', 'error');
            }
        } catch (error: any) {
            showToast(error?.response?.data?.description || 'An error occurred during approval', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDecline = async (reason: string, additionalReason: string) => {
        if (!request) return;
        setIsProcessing(true);
        try {
            const response = await apiRequest('AccountUpgrade/approve-reject', {
                payload: {
                    requestId: request.id,
                    status: 4,
                    rejectionReason: reason,
                    additionalRejectionReason: additionalReason,
                }
            });
            if (response?.isSuccessful) {
                showToast('Request declined successfully', 'success');
                setShowDeclineModal(false);
                setTimeout(() => router.push('/account-upgrade-requests'), 1500);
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
        'FinacleApproved': 'bg-[#EBF5FF] text-[#0088FF]',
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
                    <Link href="/account-upgrade-requests" className="text-blue-600 underline">Back to Requests</Link>
                </div>
            </AppLayout>
        );
    }

    const statusLabel = StatusEnum[request.status] ?? 'Unknown';
    const tabs: TabType[] = ['Customer Details'];
    if (addressInfo) tabs.push('Address');
    tabs.push('Documents');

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
                    <Link href="/account-upgrade-requests" className="p-1 hover:bg-gray-100 rounded-full transition-colors">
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
                                <p className='text-[#344054] text-base font-normal'>Upgrade Type</p>
                                <span className={`inline-block px-2 py-1 mt-1 rounded-[4px] text-[12px] font-medium ${request.requestedTier === 'Tier2' ? 'bg-[#EBF5FF] text-[#0088FF]' :
                                    request.requestedTier === 'Tier3' ? 'bg-[#FBEDFC] text-[#CB30E0]' : 'bg-gray-100 text-gray-600'
                                    }`}>
                                    {formatTier(request.requestedTier)}
                                </span>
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
                                    className="!w-auto px-6 flex items-center gap-2"
                                    isLoading={isProcessing}
                                >
                                    <FaCheck size={16} />
                                    <p>Approve Request</p>
                                </Button>
                            </div>
                        )}

                        {canReview && (
                            <Button
                                onClick={handleReview}
                                className="!w-auto px-6 flex items-center gap-2"
                                isLoading={isProcessing}
                            >
                                <FaCheck size={16} />
                                <p>Review Request</p>
                            </Button>
                        )}
                    </div>

                    <ApproveRequestModal isOpen={showApproveModal} onClose={() => setShowApproveModal(false)} onApprove={handleApprove} isLoading={isProcessing} />
                    <DeclineRequestModal isOpen={showDeclineModal} onClose={() => setShowDeclineModal(false)} onDecline={handleDecline} isLoading={isProcessing} />

                    <div className='grid grid-cols-2 lg:grid-cols-4 gap-6 mt-8 pt-6 border-t border-[#E3E8EF]'>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Current Tier</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>{formatTier(request.currentTier)}</p>
                        </div>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Request Date</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>
                                {new Date(request.requestedDate).toLocaleString('en-GB', {
                                    day: '2-digit', month: '2-digit', year: 'numeric',
                                    hour: '2-digit', minute: '2-digit'
                                })}
                            </p>
                        </div>
                        <div>
                            <p className='text-base text-[#344054] font-normal'>Account Number</p>
                            <p className='text-[#101828] text-[18px] font-medium mt-1'>{request.accountNumber}</p>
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
                            {request.additionalRejectionReason && (
                                <>
                                    <p className='text-base text-[#344054] font-normal mt-4'>Additional Reason</p>
                                    <p className='text-[#101828] text-[16px] font-medium mt-1'>{request.additionalRejectionReason}</p>
                                </>
                            )}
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
                <div className='bg-[#F8FAFC] border border-[#E3E8EF] rounded-[16px] py-6 px-6'>
                    {isInfoLoading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
                        </div>
                    ) : (
                        <>
                            {activeTab === 'Customer Details' && (
                                <CustomerDetailsSection
                                    customer={customerInfo}
                                />
                            )}

                            {activeTab === 'Address' && addressInfo && (
                                <AddressSection address={addressInfo} />
                            )}

                            {activeTab === 'Documents' && (
                                <DocumentsSection accountNumber={request.accountNumber} showToast={showToast} />
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

// ─── Customer Details Tab ─────────────────────────────────────────────────────

function CustomerDetailsSection({
    customer,
}: {
    customer: CustomerDetails | null;
}) {
    if (!customer) {
        return <p className="text-[#667085] text-base py-8 text-center italic">No customer details available.</p>;
    }

    const field = (label: string, value: string | undefined | null) => (
        <div>
            <p className='text-[#344054] text-base font-normal'>{label}</p>
            <p className='text-[#101828] text-[18px] font-medium mt-2'>{value || '—'}</p>
        </div>
    );

    return (
        <div>
            {/* Personal */}
            <div className='border-b border-[#E3E8EF] pb-8'>
                <p className='text-[#000000] text-[20px] lg:text-[24px] font-medium'>Personal Information</p>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-8 mt-6'>
                    {field('Full Name', customer.fullName || `${customer.firstName} ${customer.middleName ?? ''} ${customer.lastName}`.trim())}
                    {field('Date of Birth', customer.dateOfBirth ? formatDate(customer.dateOfBirth) : null)}
                    {field('Gender', customer.gender)}
                    {field('Marital Status', customer.maritalStatus)}
                    {field('BVN', customer.bvn)}
                </div>
            </div>

            {/* Contact */}
            <div className='mt-8'>
                <p className='text-[#000000] text-[20px] lg:text-[24px] font-medium'>Contact Information</p>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-8 mt-6'>
                    {field('Phone Number', customer.phoneNumber1)}
                    {customer.phoneNumber2 && field('Alternate Phone', customer.phoneNumber2)}
                    {field('Email Address', customer.email)}
                    {field('Address Line 1', customer.addressLine1)}
                    {customer.addressLine2 && field('Address Line 2', customer.addressLine2)}
                    {field('City', customer.city)}
                    {field('LGA', customer.lga)}
                    {field('State', customer.state)}
                </div>
            </div>
        </div>
    );
}

// ─── Address Tab ─────────────────────────────────────────────────────────────

function AddressSection({ address }: { address: AddressInfo }) {
    const field = (label: string, value: string | undefined | null) => (
        <div>
            <p className='text-[#344054] text-base font-normal'>{label}</p>
            <p className='text-[#101828] text-[18px] font-medium mt-2'>{value || '—'}</p>
        </div>
    );

    return (
        <div>
            <p className='text-[#000000] text-[20px] lg:text-[24px] font-medium mb-6'>Residential Address Information</p>
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
                {field('House Number', address.houseNumber)}
                {field('Street', address.street)}
                {field('Landmark', address.landmark)}
                {field('City', address.city)}
                {field('State', address.state)}
                {field('Country', address.country)}
                {field('Postal Code', address.postalCode)}
            </div>
        </div>
    );
}

// ─── Documents Tab ────────────────────────────────────────────────────────────

function DocumentsSection({
    accountNumber,
    showToast,
}: {
    accountNumber: string;
    showToast: (msg: string, type: ToastType) => void;
}) {
    const [documents, setDocuments] = useState<DocumentItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetch = async () => {
            setIsLoading(true);
            try {
                const response = await apiRequest('AccountUpgrade/documents', {
                    payload: { accountNumber }
                });
                if (response?.isSuccessful && Array.isArray(response.data)) {
                    setDocuments(response.data);
                } else {
                    showToast('Could not load documents', 'error');
                }
            } catch {
                showToast('No documents found for this account.', 'error');
            } finally {
                setIsLoading(false);
            }
        };
        if (accountNumber) fetch();
    }, [accountNumber]);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-16">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
            </div>
        );
    }

    if (documents.length === 0) {
        return <p className="text-[#667085] text-base py-8 text-center">No documents available for this account.</p>;
    }

    return (
        <div className="flex flex-wrap gap-6">
            {documents.map(doc => (
                <DocumentCard key={doc.id} doc={doc} showToast={showToast} />
            ))}
        </div>
    );
}

function DocumentCard({ doc, showToast }: { doc: DocumentItem; showToast: (msg: string, type: ToastType) => void }) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const title = DocumentTypeLabel[doc.documentType] ?? doc.fileName ?? `Document ${doc.id}`;
    const isImage = doc.contentType?.startsWith('image/');

    const fetchBlob = async (): Promise<Blob | null> => {
        try {
            const response = await axios.post(
                `${BASE_URL}/AccountUpgrade/documents/${doc.id}`,
                {},
                {
                    responseType: 'blob',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                }
            );
            return response.data;
        } catch {
            return null;
        }
    };

    // Auto-load preview on mount for ALL document types (images shown inline, others available for view/download)
    useEffect(() => {
        const loadPreview = async () => {
            setIsLoadingPreview(true);
            const blob = await fetchBlob();
            if (blob) {
                setPreviewUrl(URL.createObjectURL(blob));
            }
            setIsLoadingPreview(false);
        };
        loadPreview();
        // Clean up object URL on unmount
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [doc.id]);


    const handleView = async () => {
        if (previewUrl) {
            setShowPreviewModal(true);
            return;
        }
        setIsLoadingPreview(true);
        const blob = await fetchBlob();
        if (blob) {
            const url = URL.createObjectURL(blob);
            setPreviewUrl(url);
            setShowPreviewModal(true);
        } else {
            showToast('Failed to load document preview', 'error');
        }
        setIsLoadingPreview(false);
    };

    const handleDownload = async () => {
        const blob = previewUrl
            ? await fetch(previewUrl).then(r => r.blob())
            : await fetchBlob();
        if (!blob) {
            showToast('Failed to download document', 'error');
            return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.fileName || `document-${doc.id}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <>
            <div className='w-[200px] h-[240px] border border-[#E3E8EF] rounded-[8px] bg-white overflow-hidden flex flex-col'>
                {/* Preview area */}
                <div className='bg-gray-100 flex-1 w-full flex items-center justify-center text-gray-400 overflow-hidden relative'>
                    {isLoadingPreview ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
                    ) : previewUrl && isImage ? (
                        <img src={previewUrl} alt={title} className="w-full h-full object-cover" />
                    ) : (
                        <span className="text-sm text-center px-2">{title}</span>
                    )}
                </div>

                {/* Footer */}
                <div className='p-4 border-t border-[#E3E8EF]'>
                    <p className='text-[#101828] text-[14px] font-medium truncate' title={title}>{title}</p>
                    <div className='flex flex-row gap-4 items-center mt-3'>
                        <button
                            onClick={handleView}
                            className='flex flex-row items-center gap-1 hover:opacity-80 transition-opacity'
                            disabled={isLoadingPreview}
                        >
                            <span className='text-[#344054] text-[12px] font-normal'>View</span>
                            <Image src={eyesJinxIcon} alt="view" width={16} height={16} />
                        </button>
                        <button
                            onClick={handleDownload}
                            className='flex flex-row items-center gap-1 hover:opacity-80 transition-opacity'
                        >
                            <span className='text-[#344054] text-[12px] font-normal'>Download</span>
                            <Image src={downloadIcon} alt="download" width={16} height={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Lightbox Modal */}
            {showPreviewModal && previewUrl && (
                <div
                    className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
                    onClick={() => setShowPreviewModal(false)}
                >
                    <div
                        className="bg-white rounded-[16px] max-w-3xl w-full max-h-[90vh] overflow-auto p-4 relative"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <p className="text-[#101828] font-semibold text-lg">{title}</p>
                            <button
                                onClick={() => setShowPreviewModal(false)}
                                className="text-[#697586] hover:text-gray-900 text-2xl leading-none"
                            >
                                ×
                            </button>
                        </div>
                        {isImage ? (
                            <img src={previewUrl} alt={title} className="w-full h-auto rounded-[8px]" />
                        ) : (
                            <iframe src={previewUrl} title={title} className="w-full h-[70vh] rounded-[8px]" />
                        )}
                        <button
                            onClick={handleDownload}
                            className="mt-4 flex items-center gap-2 text-[#344054] text-sm font-medium hover:opacity-80 transition-opacity"
                        >
                            <Image src={downloadIcon} alt="download" width={16} height={16} />
                            Download
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
