import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="band">
      <div className="mx-auto max-w-wrap">
        <h1 className="text-[clamp(40px,5vw,72px)]">No encontramos esta página.</h1>
        <p className="mb-6 mt-4 text-ink2">
          Puede que el link esté mal o que la página ya no exista.
        </p>
        <Link to="/" className="btn">
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
