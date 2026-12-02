import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

// La copia rápida vive en memoria; el servidor conserva la sesión compartida con vencimiento.
const cache = new Map<string, unknown>()
const valoresIniciales = new Map<string, unknown>()
const suscriptores = new Map<string, Set<(valor: unknown) => void>>()
const cambiosLocales = new Set<(clave: string, anterior: unknown, nuevo: unknown) => void>()
const CLAVE_COPIA_LOCAL = 'fisica2:datos-locales'

if (typeof window !== 'undefined') {
  // El código y su vencimiento local sobreviven a las recargas; los datos viejos se recuperan desde el servidor.
  try {
    const clavesDeSesion = new Set(['fisica2:codigo-activo', 'fisica2:ultima-actividad', CLAVE_COPIA_LOCAL, 'fisica2:ops-pendientes'])
    for (const storage of [window.localStorage, window.sessionStorage]) {
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i)
        if (key?.startsWith('fisica2:') && !(storage === window.sessionStorage && clavesDeSesion.has(key))) {
          storage.removeItem(key)
        }
      }
    }
  } catch {
    // La app puede continuar y volver a intentar al recuperar conexión.
  }
}

export const nombreRemoto = (clave: string) => clave.replace(/^fisica2:/, '')

export function leerCopiaLocal(): Record<string, unknown> | null {
  try {
    const copia = sessionStorage.getItem(CLAVE_COPIA_LOCAL)
    if (!copia) return null
    const datos: unknown = JSON.parse(copia)
    return typeof datos === 'object' && datos !== null && !Array.isArray(datos)
      ? datos as Record<string, unknown>
      : null
  } catch {
    return null
  }
}

export function guardarCopiaLocal() {
  try {
    const datos = Object.fromEntries([...cache.entries()]
      .filter(([clave]) => clave.startsWith('fisica2:'))
      .map(([clave, valor]) => [nombreRemoto(clave), valor]))
    sessionStorage.setItem(CLAVE_COPIA_LOCAL, JSON.stringify(datos))
  } catch {
    // Si el espacio local se agota, la sincronización remota sigue funcionando.
  }
}

export function borrarCopiaLocal() {
  try { sessionStorage.removeItem(CLAVE_COPIA_LOCAL) } catch { /* El navegador puede bloquear el almacenamiento. */ }
}

export function suscribirCambiosLocales(callback: (clave: string, anterior: unknown, nuevo: unknown) => void) {
  cambiosLocales.add(callback)
  return () => cambiosLocales.delete(callback)
}

export function suscribirDato(clave: string, callback: (valor: unknown) => void) {
  const lista = suscriptores.get(clave) ?? new Set<(valor: unknown) => void>()
  lista.add(callback)
  suscriptores.set(clave, lista)
  return () => {
    lista.delete(callback)
    if (!lista.size) suscriptores.delete(clave)
  }
}

function combinarInicial(inicial: unknown, remoto: unknown): unknown {
  if (Array.isArray(inicial) && Array.isArray(remoto)) {
    // Estos arreglos son de tamaño fijo en el laboratorio (7 niveles y sus tensiones).
    // Preservar posiciones finales aún vacías evita que una sesión remota las acorte.
    if (inicial.length > remoto.length && inicial.every((valor) => typeof valor === 'string' || Array.isArray(valor))) {
      const filas: unknown[] = inicial.slice()
      for (let i = 0; i < remoto.length; i++) filas[i] = combinarInicial(inicial[i], remoto[i])
      return filas
    }
    return remoto
  }
  if (Array.isArray(inicial) && typeof remoto === 'object' && remoto !== null) {
    const entradas = Object.entries(remoto)
    if (entradas.length > 0 && entradas.every(([clave]) => /^\d+$/.test(clave))) {
      const largo = Math.max(inicial.length, ...entradas.map(([clave]) => Number(clave) + 1))
      const filas = Array.from({ length: largo }, (_, i) => inicial[i])
      for (const [clave, valor] of entradas) {
        const indice = Number(clave)
        filas[indice] = combinarInicial(inicial[indice], valor)
      }
      return filas
    }
  }
  if (!inicial || !remoto || typeof inicial !== 'object' || typeof remoto !== 'object' || Array.isArray(inicial) || Array.isArray(remoto)) return remoto
  const combinado = { ...(inicial as Record<string, unknown>) }
  for (const [clave, valor] of Object.entries(remoto as Record<string, unknown>)) {
    combinado[clave] = clave in combinado ? combinarInicial(combinado[clave], valor) : valor
  }
  return combinado
}

export function hidratarDatos(datos: Record<string, unknown>, reemplazar = true) {
  const clavesNuevas = Object.keys(datos).map((clave) => `fisica2:${clave}`)
  const claves = new Set([...clavesNuevas, ...(reemplazar ? cache.keys() : [])])
  const nuevaCache = new Map(Object.entries(datos).map(([clave, valor]) => {
    const interna = `fisica2:${clave}`
    return [interna, combinarInicial(valoresIniciales.get(interna), valor)]
  }))
  for (const clave of claves) {
    const anterior = cache.get(clave)
    const valor = nuevaCache.has(clave) ? nuevaCache.get(clave) : valoresIniciales.get(clave)
    if (JSON.stringify(anterior) === JSON.stringify(valor)) continue
    if (valor !== undefined) cache.set(clave, valor)
    else cache.delete(clave)
    for (const callback of suscriptores.get(clave) ?? []) callback(valor)
  }
}

export function useStoredState<T>(key: string, inicial: T | (() => T)) {
  const [valor, setValorInterno] = useState<T>(() => {
    const inicializado = typeof inicial === 'function' ? (inicial as () => T)() : inicial
    valoresIniciales.set(key, inicializado)
    const desdeCache = cache.has(key) ? combinarInicial(inicializado, cache.get(key)) as T : inicializado
    cache.set(key, desdeCache)
    return desdeCache
  })
  const valorActual = useRef(valor)

  useEffect(() => suscribirDato(key, (remoto) => {
    if (remoto === undefined) return
    valorActual.current = remoto as T
    setValorInterno(remoto as T)
  }), [key])

  const setValor: Dispatch<SetStateAction<T>> = (siguiente) => {
    const anterior = valorActual.current
    const nuevoValor = typeof siguiente === 'function'
      ? (siguiente as (anterior: T) => T)(anterior)
      : siguiente
    valorActual.current = nuevoValor
    cache.set(key, nuevoValor)
    setValorInterno(nuevoValor)
    for (const callback of cambiosLocales) callback(key, anterior, nuevoValor)
  }

  return [valor, setValor] as const
}
