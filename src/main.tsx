import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('No se encontró #root en index.html');
const root = createRoot(rootElement);

// App se importa de forma diferida: si el .env es inválido, env.ts lanza un error
// al cargarse y lo mostramos en pantalla en lugar de una página en blanco.
import('./App')
  .then(({ App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    root.render(
      <main className="band">
        <div className="mx-auto max-w-wrap">
          <h1 className="text-4xl">No pudimos iniciar la tienda</h1>
          <pre className="mt-6 whitespace-pre-wrap text-sm text-ink2">{message}</pre>
        </div>
      </main>,
    );
  });
