import type {Metadata} from 'next';
import { LanguageProvider } from '@/lib/language-context';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'Deutsch mit Frau Asma | Learn German Online & In-Person',
  description: 'German language learning platform for Frau Asma. Learn German with interactive lessons, conversational practice, and tailored courses from A1 to B2.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
