import type { JSX } from 'react'

export type EscenaCotidiana = 'campo' | 'rc' | 'ohm'

type Ejemplo = { titulo: string; texto: string; etiqueta: string; fuente: string; url: string }

const ejemplos: Record<EscenaCotidiana, Ejemplo[]> = {
  campo: [
    {
      etiqueta: 'En tu celular',
      titulo: '¿Cómo sabe que lo tocaste?',
      texto: 'El dedo modifica el campo eléctrico de la pantalla; el sensor detecta el cambio de capacitancia y registra el toque.',
      fuente: 'Microchip · sensores táctiles',
      url: 'https://www.microchip.com/en-us/application-notes/an2934',
    },
    {
      etiqueta: 'En la impresora',
      titulo: 'La electricidad dibuja antes que la tinta',
      texto: 'Una impresora láser crea un patrón eléctrico en un tambor. Ese patrón atrae el polvo de tóner que luego pasa al papel.',
      fuente: 'HP · cómo imprime una LaserJet',
      url: 'https://www.hp.com/us-en/tech-takes/printers/glossary/laser-printers.html',
    },
  ],
  rc: [
    {
      etiqueta: 'En la cámara',
      titulo: 'El flash se prepara y ¡pum!',
      texto: 'Un circuito carga el capacitor mientras esperás; al sacar la foto, este libera su energía en un destello breve. El circuito real tiene etapas adicionales, pero la carga y descarga son la idea del laboratorio.',
      fuente: 'Universidad de Colorado · flash y capacitor',
      url: 'https://physicslabs.colorado.edu/demos/electricity-and-magnetism/capacitance/energy-stored-in-a-capacitor/camera-flash/',
    },
    {
      etiqueta: 'En un circuito de luz gradual',
      titulo: 'Una luz que no se apaga de golpe',
      texto: 'Al cargarse o descargarse el capacitor a través de una resistencia, el voltaje cambia gradualmente. La rapidez del cambio depende de R·C, como en la curva del laboratorio.',
      fuente: 'Universidad de Colorado · carga y descarga RC',
      url: 'https://physicslabs.colorado.edu/demos/electricity-and-magnetism/dc-circuits/rc-circuits/capacitor-and-light-bulbs/',
    },
  ],
  ohm: [
    {
      etiqueta: 'En una luz LED',
      titulo: 'La resistencia evita que pase corriente de más',
      texto: 'En una linterna o un indicador sencillo, la pila empuja corriente y la resistencia en serie protege el LED. Al cambiar el voltaje o la resistencia, cambia la corriente.',
      fuente: 'Texas Instruments · LED y resistencia limitadora',
      url: 'https://www.ti.com/document-viewer/lit/html/SSZTCG5',
    },
    {
      etiqueta: 'En tu casa',
      titulo: '¿Por qué no se apaga todo al desenchufar algo?',
      texto: 'Los tomacorrientes se conectan en ramas paralelas: cada aparato recibe el voltaje de la red y puede funcionar aunque otro se apague. Las corrientes de las ramas se suman.',
      fuente: 'OpenStax · resistencias en serie y paralelo',
      url: 'https://openstax.org/books/college-physics-ap-courses/pages/21-1-resistors-in-series-and-parallel',
    },
  ],
}

function DibujoCampo() {
  return (
    <svg viewBox="0 0 360 190" role="img" aria-label="Un dedo toca la pantalla y modifica el campo eléctrico">
      <defs><linearGradient id="pantalla-grad" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#172554"/><stop offset="1" stopColor="#2563eb"/></linearGradient></defs>
      <circle cx="267" cy="94" r="78" fill="#dbeafe" opacity=".65" />
      <rect x="128" y="13" width="112" height="164" rx="19" fill="#0f172a" />
      <rect x="135" y="22" width="98" height="146" rx="13" fill="url(#pantalla-grad)" />
      <rect x="169" y="28" width="31" height="4" rx="2" fill="#64748b" />
      <text x="184" y="92" textAnchor="middle" fill="white" fontSize="14" fontWeight="700">TOCÁ</text>
      <path className="preview-wave preview-wave-one" d="M151 99 C133 82 133 65 151 48" />
      <path className="preview-wave preview-wave-two" d="M218 48 C237 65 237 82 218 99" />
      <path className="preview-wave preview-wave-three" d="M145 109 C117 83 117 57 145 37" />
      <path className="preview-wave preview-wave-four" d="M224 37 C253 57 253 83 224 109" />
      <g transform="translate(-64 0)"><g className="preview-finger"><path d="M286 164 C278 151 271 140 264 129 C260 123 263 117 269 117 C274 117 280 126 284 131 L276 103 C274 96 278 92 283 94 C288 95 290 103 293 112 L292 99 C292 92 297 89 302 93 C306 96 305 104 306 113 L308 103 C310 97 315 97 318 101 C321 106 318 114 319 121 C326 113 334 119 331 126 C328 140 325 151 321 164 Z" fill="#f4b89b" stroke="#9a5b47" strokeWidth="2" /></g></g>
      <circle className="preview-touch-ring" cx="230" cy="96" r="14" fill="none" stroke="#fde68a" strokeWidth="3" />
      <text x="184" y="155" textAnchor="middle" fill="#bfdbfe" fontSize="9">sensor capacitivo</text>
      <path d="M102 156h38M240 156h15" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function DibujoImpresora() {
  return (
    <svg viewBox="0 0 360 190" role="img" aria-label="Una impresora láser atrae tóner hacia un tambor cargado">
      <rect x="234" y="35" width="76" height="112" rx="7" fill="#fff" stroke="#64748b" strokeWidth="3" />
      <path d="M248 53h46M248 64h40M248 75h44M248 126h45" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
      <rect x="62" y="66" width="176" height="66" rx="32" fill="#334155" stroke="#0f172a" strokeWidth="4" />
      <path d="M86 83h125M86 99h125M86 115h125" stroke="#60a5fa" strokeWidth="2" strokeDasharray="5 6" className="preview-drum-charge" />
      <path d="M242 96h-24" stroke="#f97316" strokeWidth="3" markerEnd="url(#toner-arrow)" />
      <defs><marker id="toner-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7z" fill="#f97316" /></marker></defs>
      <circle className="preview-toner preview-toner-one" cx="218" cy="82" r="4" fill="#f97316" />
      <circle className="preview-toner preview-toner-two" cx="218" cy="96" r="4" fill="#f97316" />
      <circle className="preview-toner preview-toner-three" cx="218" cy="110" r="4" fill="#f97316" />
      <text x="149" y="153" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="600">tambor cargado</text>
      <text x="271" y="162" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="600">papel</text>
      <path d="M74 46h148" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="110" cy="46" r="5" fill="#facc15" className="preview-laser" />
      <text x="146" y="30" textAnchor="middle" fill="#475569" fontSize="9">el láser dibuja la carga</text>
    </svg>
  )
}

function DibujoRcFlash() {
  return (
    <svg viewBox="0 0 360 190" role="img" aria-label="El capacitor de una cámara se carga y produce un flash">
      <circle cx="180" cy="95" r="78" fill="#dbeafe" opacity=".72" />
      <rect x="62" y="51" width="218" height="100" rx="18" fill="#172554" />
      <rect x="77" y="65" width="117" height="72" rx="9" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="135" cy="101" r="27" fill="#0f172a" stroke="#cbd5e1" strokeWidth="6" />
      <circle cx="135" cy="101" r="16" fill="#2563eb" opacity=".75" />
      <rect x="215" y="69" width="44" height="22" rx="5" fill="#e2e8f0" />
      <rect x="219" y="73" width="36" height="14" rx="3" fill="#fef3c7" className="preview-flash" />
      <path d="M225 58v-9m12 9v-12m12 12v-9" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
      <rect x="216" y="106" width="43" height="12" rx="6" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
      <rect className="preview-charge" x="219" y="109" width="37" height="6" rx="3" fill="#38bdf8" />
      <text x="238" y="132" textAnchor="middle" fill="#e2e8f0" fontSize="8">carga</text>
      <path d="M282 74h21v50h-21M303 99h20" fill="none" stroke="#64748b" strokeWidth="3" />
      <circle cx="327" cy="99" r="5" fill="#facc15" className="preview-flash-dot" />
      <text x="174" y="174" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="600">se carga → libera energía</text>
    </svg>
  )
}

function DibujoRcLuz() {
  return (
    <svg viewBox="0 0 360 190" role="img" aria-label="Una luz se atenúa mientras un capacitor se descarga en un circuito RC">
      <path d="M88 125h184" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
      <rect x="65" y="77" width="56" height="44" rx="9" fill="#f8fafc" stroke="#64748b" strokeWidth="3" />
      <path d="M78 89h27m-13-10v30" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
      <path d="M160 125v-19l9-7-9-7 9-7-9-7 9-7v-8" fill="none" stroke="#d97706" strokeWidth="4" strokeLinejoin="round" />
      <text x="168" y="140" textAnchor="middle" fill="#78350f" fontSize="10">R</text>
      <path d="M232 81v42m12-42v42" stroke="#2563eb" strokeWidth="5" strokeLinecap="round" />
      <text x="238" y="69" textAnchor="middle" fill="#1e3a8a" fontSize="11" fontWeight="700">C</text>
      <path d="M244 102h62v48H92V121" fill="none" stroke="#64748b" strokeWidth="3" />
      <path d="M306 88c15 0 23 11 23 23s-8 23-23 23l-9-10v-26z" fill="#fef3c7" stroke="#d97706" strokeWidth="3" className="preview-fade-lamp" />
      <path d="M326 89l13-8m-8 20 16-3m-17 19 14 6" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" className="preview-rays" />
      <path className="preview-cap-discharge" d="M93 100h64m18 0h52m24 0h62" />
      <text x="180" y="174" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="600">el brillo baja mientras C se descarga</text>
    </svg>
  )
}

function DibujoOhmLed() {
  return (
    <svg viewBox="0 0 360 190" role="img" aria-label="Una pila enciende un LED con una resistencia en serie">
      <rect x="75" y="65" width="54" height="60" rx="8" fill="#f8fafc" stroke="#64748b" strokeWidth="3" />
      <path d="M86 58h32v7H86z" fill="#64748b" />
      <path d="M91 82h22m-11-11v22" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
      <text x="102" y="113" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">PILA</text>
      <path d="M129 77h36l8 9-8 9h-36l8-9z" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
      <text x="151" y="106" textAnchor="middle" fill="#78350f" fontSize="9">R</text>
      <path d="M173 86h48" stroke="#475569" strokeWidth="4" />
      <path d="M221 70l30 16-30 16z" fill="#fde68a" stroke="#d97706" strokeWidth="3" className="preview-led" />
      <path d="M251 72v28" stroke="#d97706" strokeWidth="3" />
      <path d="M251 86h38v39H75V65" fill="none" stroke="#475569" strokeWidth="4" strokeLinejoin="round" />
      <path className="preview-current" d="M129 77h36l8 9-8 9h-36l8-9zM173 86h48M251 86h38v39H75V65" />
      <path d="M265 64l15-14m-7 23 19-7" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" className="preview-rays" />
      <text x="180" y="157" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="600">una pila, una resistencia y un LED</text>
      <text x="180" y="173" textAnchor="middle" fill="#64748b" fontSize="9">la resistencia limita la corriente</text>
    </svg>
  )
}

function DibujoCasaParalelo() {
  return (
    <svg viewBox="0 0 360 190" role="img" aria-label="Tres aparatos conectados en ramas paralelas a la red eléctrica">
      <path d="M79 48v98m204-98v98" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
      <text x="79" y="36" textAnchor="middle" fill="#475569" fontSize="10">fase</text>
      <text x="283" y="36" textAnchor="middle" fill="#475569" fontSize="10">neutro</text>
      <path d="M79 67h45m43 0h116M79 97h45m43 0h116M79 127h45m43 0h116" stroke="#64748b" strokeWidth="3" />
      <rect x="123" y="56" width="45" height="22" rx="5" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
      <path d="M134 67h22m-11-8v16" stroke="#d97706" strokeWidth="2" />
      <rect x="123" y="86" width="45" height="22" rx="5" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
      <path d="M135 92v10m8-10v10m8-10v10" stroke="#1d4ed8" strokeWidth="2" />
      <rect x="123" y="116" width="45" height="22" rx="5" fill="#dcfce7" stroke="#15803d" strokeWidth="2" />
      <rect x="137" y="120" width="17" height="13" rx="2" fill="none" stroke="#15803d" strokeWidth="2" />
      <path className="preview-branch-current" d="M84 67h198M84 97h198M84 127h198" />
      <text x="181" y="165" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="600">misma tensión · ramas independientes</text>
      <text x="181" y="180" textAnchor="middle" fill="#64748b" fontSize="9">luz · cargador · televisor</text>
    </svg>
  )
}

const ilustraciones: Record<EscenaCotidiana, (() => JSX.Element)[]> = {
  campo: [DibujoCampo, DibujoImpresora],
  rc: [DibujoRcFlash, DibujoRcLuz],
  ohm: [DibujoOhmLed, DibujoCasaParalelo],
}

export function PreviewCotidiano({ escena }: { escena: EscenaCotidiana }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {ejemplos[escena].map((ejemplo, i) => {
        const Dibujo = ilustraciones[escena][i]
        return (
          <article key={ejemplo.titulo} className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-sky-50 via-white to-indigo-50">
            <div className="px-3 pt-3 sm:px-4 sm:pt-4"><Dibujo /></div>
            <div className="px-4 pb-4">
              <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-800">{ejemplo.etiqueta}</span>
              <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">{ejemplo.titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{ejemplo.texto}</p>
              <a className="mt-3 inline-flex min-h-11 items-center text-xs font-semibold text-blue-800 underline" href={ejemplo.url} target="_blank" rel="noreferrer">{ejemplo.fuente}</a>
            </div>
          </article>
        )
      })}
    </div>
  )
}
