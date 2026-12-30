import './globals.css';

export const metadata = {
  title: 'Magic Box – ekrano valdymas',
  description: 'Reklamų planavimas ir valdymas Alytaus kampiniam LED ekranui'
};

export default function RootLayout({ children }) {
  return (
    <html lang="lt">
      <body>{children}</body>
    </html>
  );
}
