"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import AppLayout from "@/layouts/appLayout";


export default function Dashboard() {
    const router = useRouter();

    return (
        <AppLayout>
            dashboard page
        </AppLayout>
    );
}
