import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DeskView } from '../desk/desk-view';
import { SoundButton } from '../sound/sound-button';
import './globals.css';

const display = localFont({ src: '../fonts/londrina-solid-900.woff2', weight: '900', variable: '--font-display' });
const lettering = localFont({ src: '../fonts/shantell-sans.woff2', weight: '300 800', variable: '--font-lettering' });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL ?? (host ? `https://${host}` : 'http://localhost:3105');

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Aranhaverso: sete gibis, sete dimensões', template: '%s | Aranhaverso' },
  description: 'Sete personagens do Aranhaverso, cada um impresso do jeito da própria dimensão. Projeto de fã, sem fins comerciais.',
  openGraph: { type: 'website', locale: 'pt_BR', siteName: 'Aranhaverso', images: [{ url: '/previa/mesa.jpg', width: 1200, height: 630, alt: 'Sete gibis espalhados numa base de corte verde' }] },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#1c4f44' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${lettering.variable}`}>
      <body>
        <a className="skip" href="#conteudo">Pular para o conteúdo</a>
        <DeskView>
          <header className="top">
            <Link href="/" className="wordmark">Aranhaverso</Link>
            <nav aria-label="Principal">
              <Link href="/comparar" className="sticker small">Comparar</Link>
              <Link href="/quiz" className="sticker small">Quiz</Link>
            </nav>
            <SoundButton />
          </header>
          {children}
        </DeskView>
        <footer className="foot">
          <p>
            <strong>Projeto de fã, sem fins comerciais.</strong> Os personagens são da Marvel e da Sony. Começou num curso da DIO e foi refeito do zero.
          </p>
          <p>Projeto de portfólio, sem fins comerciais.</p>
          <nav aria-label="Rodapé">
            <Link href="/comparar" className="sticker small">Comparar dois</Link>
            <Link href="/quiz" className="sticker small">Fazer o quiz</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
