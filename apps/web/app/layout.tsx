import type { ReactNode } from 'react';

export const metadata = {
  title: 'AWA',
  description: 'AWA platform',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
