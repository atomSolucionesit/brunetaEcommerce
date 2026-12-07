import { useState, type FormEvent } from 'react';
import { Reveal } from '@/components/ui/Reveal';
import { env } from '@/config/env';
import { formText } from '@/lib/form';
import { useContactEcommerce } from '@/hooks/useContact';

const STEPS = [
  ['Nos contás', 'Medidas, fotos del ambiente y lo que ya tenés.'],
  ['Te proponemos', 'Distribución, muebles y paleta, con precios.'],
  ['Lo armamos', 'Entrega e instalación en Paso de los Libres y zona.'],
] as const;

const ROOMS = ['Living', 'Comedor', 'Dormitorio', 'Home office', 'Toda la casa'] as const;

/** Diseño de interiores: el formulario va a POST /email/contact-ecommerce. */
export function InteriorsSection() {
  const contact = useContactEcommerce();
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => formText(fd, k);
    const name = get('name');
    const email = get('email');
    const phone = get('phone');
    if (!name || (!email && !phone)) {
      setMsg({ text: 'Dejanos tu nombre y un email o teléfono para responderte.', error: true });
      return;
    }
    contact.mutate(
      {
        name,
        email,
        phone,
        service: `Diseño de interiores · ${get('room')}`,
        message: get('message'),
      },
      {
        onSuccess: () => {
          setMsg({
            text: `Gracias, ${name}. Te escribimos en el día.${env.mock ? ' (Prototipo: la consulta no se envió.)' : ''}`,
            error: false,
          });
          form.reset();
        },
        onError: () =>
          setMsg({
            text: 'No pudimos enviar la consulta. Probá de nuevo o escribinos por Instagram.',
            error: true,
          }),
      },
    );
  };

  return (
    <section id="interiores" className="band bg-cream">
      <div className="mx-auto grid max-w-wrap items-start gap-[clamp(32px,6vw,96px)] min-[861px]:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]">
        <Reveal>
          <h2>Diseño de interiores</h2>
          <p className="mt-[18px] max-w-[46ch] text-lg">
            No hace falta saber qué querés. Vemos tu espacio, cómo lo usás y armamos una propuesta
            con muebles, colores y deco que van juntos.
          </p>
          <div className="mt-11 grid gap-3.5 min-[861px]:grid-cols-3 min-[861px]:gap-5">
            {STEPS.map(([title, text]) => (
              <div key={title} className="border-t border-ink pt-3.5">
                <b className="mb-1.5 block font-display text-[22px] font-normal leading-[1.15]">
                  {title}
                </b>
                <span className="text-[15px] text-ink2">{text}</span>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal>
          <form
            noValidate
            onSubmit={submit}
            className="grid gap-4 rounded-card border border-line bg-paper p-[clamp(22px,3vw,36px)]"
          >
            <h3 className="text-[28px]">Pedí tu propuesta</h3>
            <div className="grid gap-3 min-[861px]:grid-cols-2">
              <label className="form-label">
                Nombre
                <input name="name" className="field" autoComplete="name" />
              </label>
              <label className="form-label">
                Teléfono
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  className="field"
                  autoComplete="tel"
                />
              </label>
            </div>
            <label className="form-label">
              Email
              <input name="email" type="email" className="field" autoComplete="email" />
            </label>
            <label className="form-label">
              Ambiente
              <select name="room" className="field">
                {ROOMS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Contanos un poco
              <textarea
                name="message"
                className="field"
                placeholder="Medidas aproximadas, estilo, qué te gustaría cambiar…"
              />
            </label>
            <button type="submit" className="btn" disabled={contact.isPending}>
              {contact.isPending ? 'Enviando…' : 'Enviar consulta'}
            </button>
            {msg && (
              <p className={`msg ${msg.error ? 'err' : ''}`} role="status">
                {msg.text}
              </p>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  );
}
