import React from 'react';
import axios from 'axios';
import { Modal } from './Modal';
import { Select } from './Select';
import { Button } from './Button';

interface DeclineRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDecline: (reason: string, additionalReason: string) => void;
    isLoading?: boolean;
}

export const DeclineRequestModal: React.FC<DeclineRequestModalProps> = ({
    isOpen,
    onClose,
    onDecline,
    isLoading = false,
}) => {
    const [reason, setReason] = React.useState('');
    const [additionalReason, setAdditionalReason] = React.useState('');
    const [reasons, setReasons] = React.useState<{ value: string; label: string }[]>([]);
    const [isFetchingReasons, setIsFetchingReasons] = React.useState(false);

    React.useEffect(() => {
        const fetchReasons = async () => {
            if (!isOpen) return;
            setIsFetchingReasons(true);
            try {
                const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
                const response = await axios.get('https://ribwebadminapi.tatumbank.com:8049/api/AccountUpgrade/rejection-messages', {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });
                if (response.data?.isSuccessful && Array.isArray(response.data.data)) {
                    const mappedReasons = response.data.data.map((item: any) => ({
                        value: item.rejectionReason,
                        label: item.rejectionReason
                    }));
                    setReasons(mappedReasons);
                }
            } catch (error) {
                console.error("Failed to fetch rejection reasons:", error);
                // Fallback to minimal reasons if API fails
                // setReasons([
                //     { value: "Invalid documents", label: "Invalid documents" },
                //     { value: "Information mismatch", label: "Information mismatch" }
                // ]);
            } finally {
                setIsFetchingReasons(false);
            }
        };

        fetchReasons();
    }, [isOpen]);

    const handleSubmit = () => {
        if (reason) {
            onDecline(reason, additionalReason);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Declined Request">
            <div className="space-y-8">
                <Select
                    label="Reason for decline"
                    placeholder={isFetchingReasons ? "Loading..." : "Select reason"}
                    options={reasons}
                    value={reason}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setReason(e.target.value)}
                    disabled={isFetchingReasons || isLoading}
                />

                <div className="space-y-2">
                    <label className="text-sm font-medium text-[#344054]">Other reasons</label>
                    <textarea
                        className="w-full p-4 border border-[#D0D5DD] rounded-[8px] focus:ring-2 focus:ring-[#002244] focus:border-transparent outline-none transition-all duration-200 min-h-[120px] resize-none text-[#101828] placeholder:text-[#667085]"
                        placeholder="Enter other reasons"
                        value={additionalReason}
                        onChange={(e) => setAdditionalReason(e.target.value)}
                        disabled={isLoading}
                    />
                </div>

                <Button
                    onClick={handleSubmit}
                    disabled={!reason || isFetchingReasons}
                    className="w-full bg-[#F04438]! hover:bg-[#D93025]! text-white! border-none py-4 text-base font-semibold"
                    isLoading={isLoading}
                >
                    Decline Request
                </Button>
            </div>
        </Modal>
    );
};
