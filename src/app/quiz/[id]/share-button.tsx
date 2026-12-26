'use client';

import { useState } from 'react';

type State = 'idle' | 'copied' | 'failed';

const labels: Record<State, string> = {
  idle: 'Compartilhar resultado',
  copied: 'Link copiado',
  failed: 'Não deu para copiar',
};

export function ShareButton({ earth }: { earth: string }) {
  const [state, setState] = useState<State>('idle');

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `Eu sou da Terra-${earth}. E você?`, url });
      else {
        await navigator.clipboard.writeText(url);
        setState('copied');
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setState('failed');
    }
  };

  return (
    <>
      <button type="button" className="sticker" onClick={share}><span role="status">{labels[state]}</span></button>
      {state === 'failed' && <p>Copie o endereço que está na barra do navegador.</p>}
    </>
  );
}
