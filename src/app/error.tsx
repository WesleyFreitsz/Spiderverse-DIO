'use client';

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main id="conteudo" className="notice">
      <h1>A impressora engasgou</h1>
      <p>Deu erro ao montar esta página. Tente de novo; se continuar, recarregue o site.</p>
      <button type="button" className="sticker yellow" onClick={retry}>Tentar de novo</button>
    </main>
  );
}
