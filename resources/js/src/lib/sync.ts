import { useSyncExternalStore } from 'react'
import { borrarCopiaLocal, guardarCopiaLocal, hidratarDatos, leerCopiaLocal, nombreRemoto, suscribirCambiosLocales } from './storage'

type Operacion = { op: 'set' | 'remove'; path: string[]; value?: unknown }
type RespuestaSesion = { codigo: string; datos: Record<string, unknown>; vence_en?: string }
const CLAVE_CODIGO = 'fisica2:codigo-activo'
const CLAVE_ULTIMA_ACTIVIDAD = 'fisica2:ultima-actividad'
const CLAVE_OPERACIONES_PENDIENTES = 'fisica2:ops-pendientes'
const INACTIVIDAD_MAXIMA = 12 * 60 * 60 * 1000
const operacionesPendientes = new Map<string, Operacion[]>()
const suscriptoresEstado = new Set<() => void>()
let estado: 'conectado' | 'sincronizando' | 'sin-conexion' = 'conectado'
let timer: number | undefined
let temporizadorEnvio: number | undefined
let temporizadorInactividad: number | undefined
let envio: Promise<void> | null = null
let sincronizacionActiva = false
let sincronizacion: Promise<boolean> | null = null
let fallosLectura = 0
let fallosEnvio = 0

function esperaConVariacion(base: number) {
  return Math.round(base * (0.8 + Math.random() * 0.4))
}

export function codigoActivo(): string {
  try { return sessionStorage.getItem(CLAVE_CODIGO) ?? '' } catch { return '' }
}

function programarCierrePorInactividad() {
  if (temporizadorInactividad !== undefined) window.clearTimeout(temporizadorInactividad)
  if (!codigoActivo()) return

  try {
    let ultimaActividad = Number(sessionStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD))
    if (!ultimaActividad || !Number.isFinite(ultimaActividad)) {
      ultimaActividad = Date.now()
      sessionStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(ultimaActividad))
    }
    const restante = INACTIVIDAD_MAXIMA - (Date.now() - ultimaActividad)
    if (restante <= 0) {
      cerrarPorInactividad()
      return
    }
    temporizadorInactividad = window.setTimeout(cerrarPorInactividad, restante)
  } catch {
    // Si el navegador bloquea sessionStorage, la sesión sigue activa en esta pestaña.
  }
}

function registrarActividad() {
  if (!codigoActivo()) return
  try { sessionStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now())) } catch { /* Sin almacenamiento, sigue la sesión actual. */ }
  programarCierrePorInactividad()
}

function cerrarPorInactividad() {
  abandonarSesionLocal()
  window.dispatchEvent(new Event('fisica2:sesion-expirada'))
}

function guardarCodigo(codigo: string) {
  try {
    if (codigo) {
      sessionStorage.setItem(CLAVE_CODIGO, codigo)
      sessionStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now()))
      programarCierrePorInactividad()
    } else {
      sessionStorage.removeItem(CLAVE_CODIGO)
      sessionStorage.removeItem(CLAVE_ULTIMA_ACTIVIDAD)
      if (temporizadorInactividad !== undefined) window.clearTimeout(temporizadorInactividad)
      temporizadorInactividad = undefined
    }
  } catch {
    // La sesión sigue disponible mientras esta pestaña esté abierta.
  }
}

function cargarOperacionesPendientes(codigo: string) {
  if (!codigo || operacionesPendientes.has(codigo)) return
  try {
    const pendientes = sessionStorage.getItem(CLAVE_OPERACIONES_PENDIENTES)
    const parseadas: unknown = pendientes ? JSON.parse(pendientes) : []
    if (Array.isArray(parseadas)) operacionesPendientes.set(codigo, parseadas as Operacion[])
  } catch {
    operacionesPendientes.set(codigo, [])
  }
}

function guardarOperacionesPendientes(codigo: string) {
  try {
    const pendientes = operacionesPendientes.get(codigo) ?? []
    if (pendientes.length) sessionStorage.setItem(CLAVE_OPERACIONES_PENDIENTES, JSON.stringify(pendientes))
    else sessionStorage.removeItem(CLAVE_OPERACIONES_PENDIENTES)
  } catch {
    // Los cambios siguen en memoria y se reintentan mientras la pestaña esté abierta.
  }
}

function notificarEstado(nuevo: typeof estado) {
  if (estado === nuevo) return
  estado = nuevo
  suscriptoresEstado.forEach((callback) => callback())
}

export function useEstadoSincronizacion() {
  return useSyncExternalStore((callback) => {
    suscriptoresEstado.add(callback)
    return () => suscriptoresEstado.delete(callback)
  }, () => estado, () => 'conectado')
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function diferenciar(anterior: unknown, nuevo: unknown, path: string[] = []): Operacion[] {
  if (Object.is(anterior, nuevo)) return []
  if (esObjeto(anterior) && esObjeto(nuevo)) {
    const ops: Operacion[] = []
    const claves = new Set([...Object.keys(anterior), ...Object.keys(nuevo)])
    for (const clave of claves) {
      if (!(clave in nuevo)) ops.push({ op: 'remove', path: [...path, clave] })
      else if (!(clave in anterior)) ops.push({ op: 'set', path: [...path, clave], value: nuevo[clave] })
      else ops.push(...diferenciar(anterior[clave], nuevo[clave], [...path, clave]))
    }
    return ops
  }
  if (Array.isArray(anterior) && Array.isArray(nuevo)) {
    if (anterior.length > nuevo.length) {
      // Reemplazar la lista completa hace que un reintento tras perder la respuesta
      // sea idempotente; repetir un remove por índice podría borrar otra fila.
      return [{ op: 'set', path, value: nuevo }]
    }
    const ops: Operacion[] = []
    const comunes = Math.min(anterior.length, nuevo.length)
    for (let i = 0; i < comunes; i++) ops.push(...diferenciar(anterior[i], nuevo[i], [...path, String(i)]))
    if (nuevo.length > anterior.length) {
      for (let i = anterior.length; i < nuevo.length; i++) ops.push({ op: 'set', path: [...path, String(i)], value: nuevo[i] })
    }
    return ops
  }
  return [{ op: 'set', path, value: nuevo }]
}

function aplicarOperacion(datos: Record<string, unknown>, operacion: Operacion) {
  const [primero, ...resto] = operacion.path
  if (!primero || resto.length === 0) return
  let actual: Record<string | number, unknown> | unknown[] = datos
  for (const parte of [primero, ...resto.slice(0, -1)]) {
    const clave: string | number = /^\d+$/.test(parte) ? Number(parte) : parte
    if (Array.isArray(actual)) {
      while (actual.length <= Number(clave)) actual.push(null)
      if (actual[Number(clave)] == null || typeof actual[Number(clave)] !== 'object') actual[Number(clave)] = {}
      actual = actual[Number(clave)] as Record<string | number, unknown>
    } else {
      if (actual[clave] == null || typeof actual[clave] !== 'object') actual[clave] = {}
      actual = actual[clave] as Record<string | number, unknown>
    }
  }
  const ultimo = resto.at(-1)!
  const clave: string | number = /^\d+$/.test(ultimo) ? Number(ultimo) : ultimo
  if (Array.isArray(actual) && typeof clave === 'number') {
    if (operacion.op === 'remove') actual.splice(clave, 1)
    else actual[clave] = operacion.value
  } else if (operacion.op === 'remove') delete (actual as Record<string | number, unknown>)[clave]
  else (actual as Record<string | number, unknown>)[clave] = operacion.value
}

async function pedir(url: string, init?: RequestInit): Promise<Response> {
  const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content
  return fetch(url, { ...init, headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}), ...init?.headers } })
}

async function leerSesion(codigo: string): Promise<RespuestaSesion> {
  const respuesta = await pedir(`/api/grupos/${encodeURIComponent(codigo)}`)
  if (!respuesta.ok) {
    const error = new Error(respuesta.status === 404 ? 'El código no existe o la sesión venció.' : 'No se pudo conectar con el servidor.')
    Object.assign(error, { status: respuesta.status })
    throw error
  }
  return respuesta.json() as Promise<RespuestaSesion>
}

export async function crearSesion(datosGrupo: unknown): Promise<string> {
  const respuesta = await pedir('/api/grupos', { method: 'POST', body: JSON.stringify({ datos: { grupo: datosGrupo } }) })
  if (!respuesta.ok) throw new Error('No se pudo crear el espacio del grupo. Revisá la conexión e intentá de nuevo.')
  const sesion = await respuesta.json() as RespuestaSesion
  guardarCodigo(sesion.codigo)
  hidratarDatos(sesion.datos)
  guardarCopiaLocal()
  notificarEstado('conectado')
  return sesion.codigo
}

export async function unirseASesion(codigoIngresado: string): Promise<RespuestaSesion> {
  const codigo = codigoIngresado.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g)?.join('-') ?? ''
  const sesion = await leerSesion(codigo)
  guardarCodigo(sesion.codigo)
  operacionesPendientes.delete(sesion.codigo)
  guardarOperacionesPendientes(sesion.codigo)
  hidratarDatos(sesion.datos)
  guardarCopiaLocal()
  notificarEstado('conectado')
  return sesion
}

export async function recuperarSesionActiva(): Promise<boolean> {
  const codigo = codigoActivo()
  if (!codigo) return false
  cargarOperacionesPendientes(codigo)
  programarCierrePorInactividad()
  if (!codigoActivo()) return false
  const copiaLocal = leerCopiaLocal()
  if (copiaLocal) hidratarDatos(copiaLocal)
  try {
    const sesion = await leerSesion(codigo)
    const datos = { ...sesion.datos }
    for (const operacion of operacionesPendientes.get(codigo) ?? []) aplicarOperacion(datos, operacion)
    hidratarDatos(datos)
    guardarCopiaLocal()
    notificarEstado('conectado')
    return true
  } catch (error) {
    if ((error as { status?: number }).status === 404) {
      guardarCodigo('')
      hidratarDatos({})
      borrarCopiaLocal()
      operacionesPendientes.delete(codigo)
      guardarOperacionesPendientes(codigo)
      notificarEstado('conectado')
    }
    else {
      notificarEstado('sin-conexion')
      return Boolean(copiaLocal)
    }
    return false
  }
}

export function abandonarSesionLocal() {
  const codigo = codigoActivo()
  guardarCodigo('')
  operacionesPendientes.delete(codigo)
  guardarOperacionesPendientes(codigo)
  borrarCopiaLocal()
  operacionesPendientes.clear()
  hidratarDatos({})
}

function programarEnvio(retardo = 300) {
  if (temporizadorEnvio !== undefined) window.clearTimeout(temporizadorEnvio)
  temporizadorEnvio = window.setTimeout(() => { void enviarPendientes() }, retardo)
}

async function enviarPendientes(): Promise<void> {
  if (envio) return envio
  const codigo = codigoActivo()
  cargarOperacionesPendientes(codigo)
  const ops = operacionesPendientes.get(codigo)
  if (!codigo || !ops?.length) return
  const lote = ops.slice(0, 250)
  notificarEstado('sincronizando')
  envio = pedir(`/api/grupos/${encodeURIComponent(codigo)}`, { method: 'PATCH', body: JSON.stringify({ ops: lote }) })
    .then(async (respuesta) => {
      if (!respuesta.ok) throw new Error('No se pudieron sincronizar los cambios.')
      const pendientes = operacionesPendientes.get(codigo) ?? []
      operacionesPendientes.set(codigo, pendientes.slice(lote.length))
      guardarOperacionesPendientes(codigo)
      fallosEnvio = 0
      notificarEstado('conectado')
    })
    .catch(() => {
      notificarEstado('sin-conexion')
    })
    .finally(() => {
      envio = null
      if (operacionesPendientes.get(codigo)?.length) {
        fallosEnvio += 1
        const espera = Math.min(60_000, 2_000 * 2 ** Math.min(fallosEnvio - 1, 5))
        programarEnvio(esperaConVariacion(espera))
      }
    })
  return envio
}

async function sincronizarDesdeServidor(): Promise<boolean> {
  if (sincronizacion) return sincronizacion
  sincronizacion = sincronizarUnaVez().finally(() => { sincronizacion = null })
  return sincronizacion
}

async function sincronizarUnaVez(): Promise<boolean> {
  const codigo = codigoActivo()
  if (!codigo || document.visibilityState === 'hidden') return true
  try {
    if (operacionesPendientes.get(codigo)?.length) await enviarPendientes()
    const sesion = await leerSesion(codigo)
    const datos = { ...sesion.datos }
    for (const operacion of operacionesPendientes.get(codigo) ?? []) aplicarOperacion(datos, operacion)
    hidratarDatos(datos, false)
    guardarCopiaLocal()
    if (!operacionesPendientes.get(codigo)?.length) notificarEstado('conectado')
    fallosLectura = 0
    return true
  } catch (error) {
    if ((error as { status?: number }).status === 404) {
      guardarCodigo('')
      hidratarDatos({})
      borrarCopiaLocal()
      operacionesPendientes.delete(codigo)
      guardarOperacionesPendientes(codigo)
      notificarEstado('conectado')
      fallosLectura = 0
      return true
    }
    notificarEstado('sin-conexion')
    return false
  }
}

function programarSincronizacion(retardo: number) {
  if (timer !== undefined) window.clearTimeout(timer)
  if (!sincronizacionActiva) return
  timer = window.setTimeout(async () => {
    const ok = await sincronizarDesdeServidor()
    if (ok) fallosLectura = 0
    else fallosLectura += 1
    const base = ok ? 8_000 : Math.min(60_000, 5_000 * 2 ** Math.min(fallosLectura - 1, 4))
    programarSincronizacion(esperaConVariacion(base))
  }, retardo)
}

function alCambiarVisibilidad() {
  if (document.visibilityState !== 'visible') return
  void sincronizarDesdeServidor().then((ok) => {
    if (ok) fallosLectura = 0
    else fallosLectura += 1
    const base = ok ? 8_000 : Math.min(60_000, 5_000 * 2 ** Math.min(fallosLectura - 1, 4))
    programarSincronizacion(esperaConVariacion(base))
  })
}

export function iniciarSincronizacion() {
  if (sincronizacionActiva) return () => undefined
  sincronizacionActiva = true
  const cancelarCambios = suscribirCambiosLocales((clave, anterior, nuevo) => {
    const codigo = codigoActivo()
    if (!codigo) return
    const operaciones = diferenciar(anterior, nuevo, [nombreRemoto(clave)])
    if (!operaciones.length) return
    const pendientes = operacionesPendientes.get(codigo) ?? []
    operacionesPendientes.set(codigo, [...pendientes, ...operaciones])
    guardarOperacionesPendientes(codigo)
    guardarCopiaLocal()
    programarEnvio()
  })
  fallosLectura = 0
  fallosEnvio = 0
  programarCierrePorInactividad()
  document.addEventListener('pointerdown', registrarActividad, true)
  document.addEventListener('keydown', registrarActividad, true)
  document.addEventListener('input', registrarActividad, true)
  programarSincronizacion(esperaConVariacion(8_000))
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
  window.addEventListener('online', alVolverInternet)
  return () => {
    cancelarCambios()
    if (timer !== undefined) window.clearTimeout(timer)
    if (temporizadorEnvio !== undefined) window.clearTimeout(temporizadorEnvio)
    if (temporizadorInactividad !== undefined) window.clearTimeout(temporizadorInactividad)
    document.removeEventListener('pointerdown', registrarActividad, true)
    document.removeEventListener('keydown', registrarActividad, true)
    document.removeEventListener('input', registrarActividad, true)
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    window.removeEventListener('online', alVolverInternet)
    sincronizacionActiva = false
  }
}

function alVolverInternet() {
  fallosLectura = 0
  fallosEnvio = 0
  void sincronizarDesdeServidor().then((ok) => {
    if (ok) programarSincronizacion(8_000)
    else programarSincronizacion(esperaConVariacion(5_000))
  })
  programarEnvio(0)
}
