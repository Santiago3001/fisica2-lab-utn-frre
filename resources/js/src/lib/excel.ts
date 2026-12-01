import * as XLSX from 'xlsx'
import JSZip from 'jszip'
import type { Bloque, Informe } from './informe'

type ImagenGrafico = Extract<Bloque, { tipo: 'imagen' }>

function nombreHoja(base: string, usados: Set<string>): string {
  const limpio = base.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28).trim() || 'Hoja'
  let nombre = limpio
  for (let numero = 2; usados.has(nombre); numero++) {
    nombre = `${limpio.slice(0, 26)} ${numero}`
  }
  usados.add(nombre)
  return nombre
}

function crearHojaTabla(tabla: Extract<Bloque, { tipo: 'tabla' }>): XLSX.WorkSheet {
  const filas = tabla.filas.map((fila) => fila.map((celda) => (typeof celda === 'number' ? celda : celda)))
  const hoja = XLSX.utils.aoa_to_sheet([[tabla.titulo], tabla.cabecera, ...filas])
  hoja['!cols'] = tabla.cabecera.map((nombre) => ({ wch: Math.min(36, Math.max(12, nombre.length + 2)) }))
  hoja['!autofilter'] = { ref: `A2:${XLSX.utils.encode_col(tabla.cabecera.length - 1)}${Math.max(2, filas.length + 2)}` }
  return hoja
}

function contenidoBase64(dataUrl: string): Uint8Array {
  const bytes = atob(dataUrl.slice(dataUrl.indexOf(',') + 1))
  return Uint8Array.from(bytes, (caracter) => caracter.charCodeAt(0))
}

function xmlImagenes(imagenes: ImagenGrafico[]): string {
  const anclas = imagenes.map((imagen, indice) => {
    const fila = indice * 23 + 1
    const idRelacion = `rId${indice + 1}`
    const nombre = (imagen.titulo || `Gráfico ${indice + 1}`).replace(/[&<>"']/g, '')
    return `<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${fila}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>9</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${fila + 20}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${indice + 1}" name="${nombre}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${idRelacion}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="6858000" cy="3429000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`
  }).join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anclas}</xdr:wsDr>`
}

async function adjuntarGraficos(archivo: ArrayBuffer, imagenes: ImagenGrafico[], numeroHoja: number): Promise<Blob> {
  const zip = await JSZip.loadAsync(archivo)
  const dibujoId = 1
  const rutaHoja = `xl/worksheets/sheet${numeroHoja}.xml`
  const xmlHojaArchivo = zip.file(rutaHoja)
  if (!xmlHojaArchivo) throw new Error('No se encontró la hoja de gráficos del Excel.')

  let xmlHoja = await xmlHojaArchivo.async('string')
  if (!xmlHoja.includes('xmlns:r=')) {
    xmlHoja = xmlHoja.replace('<worksheet ', '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ')
  }
  xmlHoja = xmlHoja.replace('</worksheet>', `<drawing r:id="rId${dibujoId}"/></worksheet>`)
  zip.file(rutaHoja, xmlHoja)

  const rutaRelacionesHoja = `xl/worksheets/_rels/sheet${numeroHoja}.xml.rels`
  const archivoRelacionesHoja = zip.file(rutaRelacionesHoja)
  let relacionesHoja = archivoRelacionesHoja
    ? await archivoRelacionesHoja.async('string')
    : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>'
  const relacionDibujo = `<Relationship Id="rId${dibujoId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${dibujoId}.xml"/>`
  relacionesHoja = relacionesHoja.replace('</Relationships>', `${relacionDibujo}</Relationships>`)
  zip.file(rutaRelacionesHoja, relacionesHoja)

  const relacionesImagenes = imagenes.map((_, indice) => `<Relationship Id="rId${indice + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${indice + 1}.png"/>`).join('')
  zip.file(`xl/drawings/drawing${dibujoId}.xml`, xmlImagenes(imagenes))
  zip.file(`xl/drawings/_rels/drawing${dibujoId}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relacionesImagenes}</Relationships>`)
  imagenes.forEach((imagen, indice) => zip.file(`xl/media/image${indice + 1}.png`, contenidoBase64(imagen.dataUrl)))

  const archivoTipos = zip.file('[Content_Types].xml')
  if (!archivoTipos) throw new Error('El Excel no contiene su lista de tipos de archivo.')
  let tipos = await archivoTipos.async('string')
  if (!tipos.includes('Extension="png"')) tipos = tipos.replace('</Types>', '<Default Extension="png" ContentType="image/png"/></Types>')
  const parteDibujo = `<Override PartName="/xl/drawings/drawing${dibujoId}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`
  if (!tipos.includes(`/xl/drawings/drawing${dibujoId}.xml`)) tipos = tipos.replace('</Types>', `${parteDibujo}</Types>`)
  zip.file('[Content_Types].xml', tipos)

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function generarExcel(informe: Informe): Promise<void> {
  const libro = XLSX.utils.book_new()
  const usados = new Set<string>()
  const tablas = informe.bloques.filter((bloque): bloque is Extract<Bloque, { tipo: 'tabla' }> => bloque.tipo === 'tabla')
  const imagenes = informe.bloques.filter((bloque): bloque is ImagenGrafico => bloque.tipo === 'imagen')

  for (const tabla of tablas) {
    XLSX.utils.book_append_sheet(libro, crearHojaTabla(tabla), nombreHoja(tabla.hoja ?? tabla.titulo, usados))
  }

  if (imagenes.length) {
    const filas = imagenes.flatMap((imagen, indice) => [[imagen.titulo || `Gráfico ${indice + 1}`], []])
    const hoja = XLSX.utils.aoa_to_sheet(filas)
    hoja['!cols'] = Array.from({ length: 10 }, () => ({ wch: 14 }))
    XLSX.utils.book_append_sheet(libro, hoja, nombreHoja('Gráficos', usados))
  }

  const datos = XLSX.write(libro, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  const graficos = imagenes.length ? await adjuntarGraficos(datos, imagenes, libro.SheetNames.length) : new Blob([datos])
  descargar(graficos, `${informe.archivo}_Datos.xlsx`)
}
