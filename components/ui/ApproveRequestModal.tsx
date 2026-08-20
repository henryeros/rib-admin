import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { IoCheckmarkCircle } from 'react-icons/io5';

interface ApproveRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApprove: () => void;
    isLoading?: boolean;
}

export const ApproveRequestModal: React.FC<ApproveRequestModalProps> = ({
    isOpen,
    onClose,
    onApprove,
    isLoading = false,
}) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <div className="flex flex-col items-center text-center space-y-4 py-4">
                <div className="bg-[#ECFDF3] p-4 rounded-full">
                    <IoCheckmarkCircle size={48} className="text-[#079455]" />
                </div>

                <h3 className="text-[24px] font-bold text-[#101828]">Approve Upgrade Request</h3>

                <p className="text-[#667085] text-lg max-w-[400px]">
                    Are you sure you want to approve this request and upgrade this account to Tier 3?
                </p>

                <div className="flex flex-col sm:flex-row gap-4 w-full pt-6">
                    <Button
                        onClick={onClose}
                        className="flex-1 bg-white! text-[#344054]! border border-[#D0D5DD] hover:bg-gray-50!"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={onApprove}
                        className="flex-1 bg-[#002244]! text-white! hover:bg-[#003366]!"
                        isLoading={isLoading}
                    >
                        Upgrade Account
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
