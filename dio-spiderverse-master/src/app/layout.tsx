import "./globals.css"
import Image from "next/image"
import Link from "next/link"

export const metadata = {
  title: 'Spider-verse',
  description: 'Explore os personagens do Aranhaverso em um carrossel parallax.',
}

export default function RootLayout({children}: { children: React.ReactNode}) {
  return (
    <html lang="pt-BR">
      <body className="
        text-white
        max-w-hero
        relative
        mx-auto
        min-h-dvh
        ">
        <header className="
          flex
          items-center
          justify-center
          m-4 mb-0
          hero-screen:m-[3rem] hero-screen:mb-0
          relative
          z-[4]
        ">
            

          <Link href="/">
            <Image
              src="/spider-logo.svg"
              alt="Spiderman"
              width={260}
              height={70}
              priority
            />
          </Link>
        </header>
        {children}
      </body>
    </html>
  )
}
