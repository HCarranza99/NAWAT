/**
 * privacidad.test.jsx
 *
 * El aviso de privacidad no es copy: es lo que se le promete a la persona antes
 * de que entregue su nombre, su edad y su distrito. Estas pruebas cuidan que la
 * promesa siga estando y siga siendo cierta.
 *
 * Lo que NO se puede probar acá: que el borrado por inactividad ocurra de
 * verdad. Hoy no está automatizado (ver la nota en src/data/privacidad.js).
 * Prometerlo y no cumplirlo es peor que no prometerlo, así que cuando exista la
 * tarea que lo ejecuta, hay que probarla aparte.
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import PrivacyNotice from '../components/PrivacyNotice'
import {
  CLAUSULA_CORTA,
  CONTACTO_DATOS,
  DIAS_HABILES_RESPUESTA,
  DOMICILIO_RESPONSABLE,
  INTRO,
  MESES_INACTIVIDAD_PARA_BORRADO,
  NIT_RESPONSABLE,
  RAZON_SOCIAL,
  RESPONSABLE,
  SECCIONES,
} from '../data/privacidad'

/** Todo el texto del aviso, junto. */
const TODO = [INTRO, ...SECCIONES.flatMap((s) => s.parrafos)].join(' ')
const seccion = (id) => SECCIONES.find((s) => s.id === id).parrafos.join(' ')

describe('el texto del aviso', () => {
  it('cubre los ocho temas que la persona necesita saber', () => {
    expect(SECCIONES.map((s) => s.id)).toEqual([
      'responsable', 'que', 'donde', 'que_no', 'para_que', 'cuanto', 'derechos', 'menores',
    ])
    // Ninguna sección vacía: una sección con título y sin cuerpo es peor que
    // no tenerla, porque aparenta cubrir algo.
    for (const s of SECCIONES) {
      expect(s.titulo.length).toBeGreaterThan(0)
      expect(s.parrafos.length).toBeGreaterThan(0)
      for (const p of s.parrafos) expect(p.trim().length).toBeGreaterThan(20)
    }
  })

  it('dice el plazo de borrado con el número real, no con una x', () => {
    const cuanto = SECCIONES.find((s) => s.id === 'cuanto').parrafos.join(' ')
    expect(cuanto).toContain(String(MESES_INACTIVIDAD_PARA_BORRADO))
    expect(cuanto.toLowerCase()).not.toMatch(/\bx\s*(meses|años)/)
  })

  it('da un correo real para pedir el borrado', () => {
    expect(CONTACTO_DATOS).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)
    const derechos = SECCIONES.find((s) => s.id === 'derechos').parrafos.join(' ')
    expect(derechos).toContain(CONTACTO_DATOS)
  })

  it('dice que ya no se piden nombre, edad ni lugar', () => {
    // Si se vuelve a encender REGISTRO_ACTIVO, esta prueba obliga a reescribir
    // el aviso antes de que quede mintiendo.
    const queNo = SECCIONES.find((s) => s.id === 'que_no').parrafos.join(' ')
    expect(queNo).toMatch(/ya no pedimos tu nombre, tu edad ni dónde vivís/i)
  })

  it('nombra a D Studio como responsable, y no dice que la hace una persona', () => {
    expect(RESPONSABLE).toBe('D Studio, S.A.S. de C.V.')
    expect(seccion('responsable')).toContain(RESPONSABLE)
    expect(INTRO).toContain(RESPONSABLE)
    expect(TODO).not.toMatch(/una persona, no una empresa/i)
  })

  it('identifica al responsable con razón social, NIT y domicilio (art. 24)', () => {
    const responsable = seccion('responsable')
    expect(responsable).toContain(RAZON_SOCIAL)
    expect(responsable).toContain(`NIT ${NIT_RESPONSABLE}`)
    expect(NIT_RESPONSABLE).toMatch(/^\d{4}-\d{6}-\d{3}-\d$/)
    expect(DOMICILIO_RESPONSABLE).toMatch(/Chalatenango/)
    expect(responsable).toContain(`con domicilio en ${DOMICILIO_RESPONSABLE}`)
  })

  it('dice quién más trata los datos y que salen del país', () => {
    const donde = seccion('donde')
    for (const proveedor of ['Supabase', 'Vercel', 'Google', 'PayPal']) {
      expect(donde).toContain(proveedor)
    }
    expect(donde).toMatch(/Estados Unidos/)
    expect(donde).toMatch(/dirección IP/)
  })

  it('no dice que ya no queda ningún nombre: Google entrega el nombre y la foto', () => {
    // En auth.users quedan el nombre y la foto de quien entró con Google. El
    // aviso de noviembre decía que los nombres "se borraron de Supabase".
    expect(seccion('que')).toMatch(/Google nos entrega además tu nombre y tu foto/)
    expect(TODO).not.toMatch(/se borraron de Supabase/i)
  })

  it('no dice que el identificador del uso es anónimo cuando puede estar ligado a una cuenta', () => {
    expect(TODO).not.toMatch(/no dice quién sos/i)
    expect(seccion('que')).toMatch(/puede estar asociado a tu cuenta/)
    expect(seccion('que')).toMatch(/ya no registramos cómo usa la app nadie/)
  })

  it('fecha el fin del registro de uso cuando de verdad terminó: 14 de diciembre', () => {
    // El cambio se escribió el 4-dic-2026, pero producción siguió con el build
    // del 1-nov hasta el 14-dic-2026 y hubo registros hasta el 11-dic. El aviso
    // anterior decía "desde diciembre" y hablaba solo del uso "antes de noviembre".
    expect(seccion('que')).toMatch(/antes del 14 de diciembre de 2026, conservamos el registro de cómo la usaste hasta esa fecha/)
    expect(seccion('que')).toMatch(/Desde el 14 de diciembre de 2026 ya no registramos/)
    expect(TODO).not.toMatch(/Desde diciembre de 2026/)
    expect(TODO).not.toMatch(/Si usaste la app antes de noviembre/)
  })

  it('cuenta lo que guarda Supabase Auth y lo que queda en el navegador', () => {
    const que = seccion('que')
    expect(que).toMatch(/dirección IP y el navegador desde los que iniciaste cada sesión/)
    expect(que).toMatch(/este navegador guarda la llave de tu sesión/)
    expect(que).toMatch(/tu nombre y tu foto/)
    // supabase.auth.signOut() no borra el token si no llega al servidor: el
    // aviso no puede prometer que se borra siempre al cerrar sesión.
    expect(que).toMatch(/sin conexión, puede quedarse guardada/)
  })

  it('cuenta el borrado del 14 de diciembre y la copia anonimizada', () => {
    // El 14-dic-2026 se borraron de producción la cohorte de la tesis y la
    // cohorte libre sin cuenta, tras exportarlas anonimizadas.
    const que = seccion('que')
    expect(que).toMatch(/El 14 de diciembre de 2026 borramos el registro de uso/)
    expect(que).toMatch(/copia anonimizada/)
    expect(que).toMatch(/Las de quienes no tenían cuenta se borraron el 14 de diciembre de 2026/)
    expect(TODO).not.toMatch(/PENDIENTE/)
  })

  it('menciona la encuesta de entrada', () => {
    expect(seccion('que')).toMatch(/encuesta de entrada/)
    expect(seccion('que')).toMatch(/alguien de tu familia/)
  })

  it('con el tutor apagado no dice que hoy se manda nada a Anthropic', () => {
    // TUTOR_ACTIVO está en false (ver data/funciones.js). Si se enciende, esta
    // prueba obliga a volver a contar en el aviso a dónde va lo que se escribe.
    expect(TODO).not.toMatch(/Anthropic/)
    expect(seccion('que_no')).toMatch(/tutor de IA está desactivado/)
    expect(seccion('que_no')).toMatch(/actualizaremos este aviso/)
  })

  it('da el plazo de respuesta de las solicitudes', () => {
    expect(seccion('derechos')).toContain(`${DIAS_HABILES_RESPUESTA} días hábiles`)
  })

  it('no promete una tabla de clasificación con nombres', () => {
    const todo = SECCIONES.flatMap((s) => s.parrafos).join(' ')
    expect(todo).not.toMatch(/nombre de pila/i)
  })

  it('la cláusula corta no promete más de lo que el aviso sostiene', () => {
    // Si alguna vez se agrega correo o teléfono al registro, esta prueba
    // obliga a revisar la frase antes de que quede mintiendo.
    expect(CLAUSULA_CORTA).toMatch(/no pedimos correo ni teléfono/i)
    expect(CLAUSULA_CORTA).toMatch(/borremos|borrar/i)
    const queNo = SECCIONES.find((s) => s.id === 'que_no').parrafos.join(' ')
    expect(queNo).toMatch(/no vendemos|no.*vendemos/i)
  })
})

describe('la cláusula dentro del registro', () => {
  it('se ve sin tener que abrir nada', () => {
    render(<PrivacyNotice />)
    expect(screen.getByText(CLAUSULA_CORTA)).toBeInTheDocument()
  })

  it('el aviso completo se abre en el mismo lugar, sin navegar', () => {
    const { container } = render(<PrivacyNotice />)

    // Nada de enlaces: RegistrationScreen se monta fuera del router y un
    // <a href> o un <Link> ahí rompe o saca a la persona del formulario.
    expect(container.querySelector('a')).toBeNull()

    const resumen = screen.getByText('Leer el aviso completo')
    const details = container.querySelector('details')
    expect(details.open).toBe(false)

    fireEvent.click(resumen)
    expect(details.open).toBe(true)

    // Y con el aviso abierto, están todos los títulos.
    for (const s of SECCIONES) {
      expect(screen.getByText(s.titulo)).toBeInTheDocument()
    }
  })
})
