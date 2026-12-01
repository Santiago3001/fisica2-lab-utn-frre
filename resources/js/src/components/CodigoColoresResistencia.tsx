const cifras = [
  ['Negro', '0', '#202124'], ['Marrón', '1', '#8b4513'], ['Rojo', '2', '#dc2626'], ['Naranja', '3', '#f97316'], ['Amarillo', '4', '#eab308'],
  ['Verde', '5', '#16a34a'], ['Azul', '6', '#2563eb'], ['Violeta', '7', '#7c3aed'], ['Gris', '8', '#9ca3af'], ['Blanco', '9', '#f8fafc'],
]

export function CodigoColoresResistencia() {
  return (
    <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 sm:p-4">
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 190 74" role="img" aria-label="Resistencia de cuatro bandas: rojo, violeta, rojo y dorado">
          <path d="M5 37h25m130 0h25" stroke="#94a3b8" strokeWidth="3" />
          <rect x="28" y="17" width="134" height="40" rx="20" fill="#e8d4ae" stroke="#ad9366" strokeWidth="2" />
          <rect className="res-banda res-banda-1" x="57" y="18" width="10" height="38" rx="2" fill="#dc2626" />
          <rect className="res-banda res-banda-2" x="81" y="18" width="10" height="38" rx="2" fill="#7c3aed" />
          <rect className="res-banda res-banda-3" x="105" y="18" width="10" height="38" rx="2" fill="#dc2626" />
          <rect className="res-banda res-banda-4" x="139" y="18" width="10" height="38" rx="2" fill="#d4a017" />
          <text x="62" y="70" textAnchor="middle" fill="#475569" fontSize="9">1</text>
          <text x="86" y="70" textAnchor="middle" fill="#475569" fontSize="9">2</text>
          <text x="110" y="70" textAnchor="middle" fill="#475569" fontSize="9">×</text>
          <text x="144" y="70" textAnchor="middle" fill="#475569" fontSize="9">±</text>
        </svg>
        <div className="min-w-0 text-sm text-slate-700">
          <p className="font-semibold">Ejemplo de lectura: 4 bandas</p>
          <p>Rojo 2 · violeta 7 · rojo ×100 · dorado ±5%</p>
          <p className="font-bold text-slate-900">27 × 100 = 2700 Ω ±5% (2,7 kΩ)</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-600">Las dos primeras bandas dan las cifras; la tercera multiplica y la cuarta indica la tolerancia. Empezá por el extremo opuesto a la banda dorada o plateada.</p>
      <p className="mt-1 text-xs text-slate-600">Es un ejemplo: cargá R1 y R2 según las bandas o el óhmetro de las resistencias que usaron.</p>
      <details className="mt-2 text-xs text-slate-700">
        <summary className="font-medium text-utn-700 underline">Ver qué valor representa cada color</summary>
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-1.5" aria-label="Colores que representan cifras de cero a nueve">
            {cifras.map(([nombre, valor, color]) => (
              <span key={nombre} className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-1 ring-1 ring-slate-200">
                <span className="inline-block h-3 w-3 rounded-full border border-slate-300" style={{ backgroundColor: color }} aria-hidden />
                {nombre} {valor}
              </span>
            ))}
          </div>
          <p>La banda multiplicadora usa el mismo orden (negro ×1 hasta blanco ×1 000 000 000); dorado ×0,1 y plata ×0,01. Como tolerancia: dorado ±5%, plata ±10%, marrón ±1% y rojo ±2%.</p>
          <a className="inline-flex min-h-11 items-center font-medium text-utn-700 underline" href="https://www.vishay.com/docs/49411/resistor_color_code_calculator.pdf" target="_blank" rel="noreferrer">Tabla de referencia de Vishay</a>
        </div>
      </details>
    </div>
  )
}
