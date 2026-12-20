import type { Metadata } from "next";
import { hasAdminSession, isAdminConfigured } from "@/lib/admin-auth";
import { isPriceStorageConfigured } from "@/lib/published-prices";
import AdminClient from "./AdminClient";

export const metadata: Metadata = {
  title: "Quản trị bảng giá",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  return (
    <AdminClient
      isConfigured={isAdminConfigured()}
      isAuthenticated={await hasAdminSession()}
      canPublish={isPriceStorageConfigured()}
    />
  );
}
