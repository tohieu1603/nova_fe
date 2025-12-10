import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nova AI Admin',
  description: 'Admin Panel for Nova AI Sales',
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
