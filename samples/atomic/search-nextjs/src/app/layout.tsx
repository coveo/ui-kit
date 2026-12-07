import type {Metadata} from 'next';
import './globals.css';
import '@coveo/atomic/themes/coveo.css';

export const metadata: Metadata = {
  title: 'Coveo Atomic React Next.js App Router Sample',
  description: 'A sample Next.js app using Coveo Atomic React components with App Router',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
