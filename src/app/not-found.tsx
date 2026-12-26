import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="conteudo" className="notice">
      <h1>Essa dimensão não existe</h1>
      <p>Pode ser um endereço digitado errado. As sete que existem estão na mesa.</p>
      <Link href="/" className="sticker yellow">Voltar para a mesa</Link>
    </main>
  );
}
