import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { getCurrentUser } from '@/lib/auth/session';
import { Navbar } from '@/components/shared/Navbar';
import { AccessDeniedBanner } from '@/components/shared/AccessDeniedBanner';
import { Footer } from '@/components/shared/Footer';
import { ScrollBehaviorManager } from '@/components/shared/ScrollBehaviorManager';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'ShikshaSetu — Learn. Teach. Support.',
  description:
    'ShikshaSetu connects students, volunteer educators, and donors to provide structured Class 6–10 learning, teaching support, and classroom resources.',
  openGraph: {
    title: 'ShikshaSetu — Learn. Teach. Support.',
    description:
      'ShikshaSetu connects students, volunteer educators, and donors to provide structured Class 6–10 learning, teaching support, and classroom resources.',
    type: 'website',
  },
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentUser = await getCurrentUser();

  return (
    <html lang="en" className={`${inter.variable} h-full antialiased font-sans`}>
      <body className="min-h-full flex flex-col bg-[#F8F7F2] text-[#25352B] selection:bg-[#4F9D69] selection:text-white">
        <ScrollBehaviorManager />
        <Navbar currentUser={currentUser} />
        <AccessDeniedBanner />
        <main className="flex-1 page-entrance">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
