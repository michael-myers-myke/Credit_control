import {

    afterEach,

    expect,

    it,

    vi

} from 'vitest'

import {

    saveSession,

    getSessionId,

    clearSession

} from '../../utils/authStorage'

import {

    puedeOperarCierres,

    validarAccesoCierres

} from '../../features/cierres/utils/permisosCierres'


// ==========================================
// SIMULACIÓN DEL CONTENIDO DEL TOKEN
// ==========================================

vi.mock('jwt-decode', () => ({

    jwtDecode: () => ({

        id: 7,

        exp: Date.now() / 1000 + 60

    })

}))


// ==========================================
// CREAR SESIÓN DE PRUEBA
// ==========================================

function iniciar(rol) {

    saveSession({

        usuario: {

            id: 7,

            rol

        },

        token: 'prueba'

    })


    return {

        usuarioId: 7,

        sessionId: getSessionId()

    }

}


// ==========================================
// LIMPIEZA
// ==========================================

afterEach(() => {

    clearSession()

})


// ==========================================
// MATRIZ DE PERMISOS
// ==========================================

it.each([

    ['admin', true, true, true],

    ['cobrador', true, true, false],

    ['otro', false, false, false],

    [undefined, false, false, false]

])(

    'permisos de %s',

    (
        rol,
        consultar,
        cerrar,
        reabrir
    ) => {

        expect(

            puedeOperarCierres(
                rol,
                'consultar'
            )

        ).toBe(consultar)


        expect(

            puedeOperarCierres(
                rol,
                'cerrar'
            )

        ).toBe(cerrar)


        expect(

            puedeOperarCierres(
                rol,
                'reabrir'
            )

        ).toBe(reabrir)

    }

)


// ==========================================
// ACCIONES DESCONOCIDAS
// ==========================================

it('rechaza acciones desconocidas', () => {

    expect(

        puedeOperarCierres(
            'admin',
            'otra'
        )

    ).toBe(false)

})


// ==========================================
// PERMISOS DEL ADMINISTRADOR
// ==========================================

it('permite al administrador reabrir', () => {

    const datos = iniciar('admin')

    expect(

        validarAccesoCierres(
            datos,
            'reabrir'
        )

    ).toMatchObject(datos)

})


// ==========================================
// PERMISOS DEL COBRADOR
// ==========================================

it('impide al cobrador reabrir', () => {

    const datos = iniciar('cobrador')

    expect(

        () => validarAccesoCierres(
            datos,
            'reabrir'
        )

    ).toThrow(/permiso/)

})


// ==========================================
// AISLAMIENTO ENTRE SESIONES
// ==========================================

it(
    'rechaza un formulario de una sesión anterior del mismo usuario',

    () => {

        const datos = iniciar('admin')


        // Se genera una nueva sesión para
        // el mismo administrador.

        iniciar('admin')


        expect(

            () => validarAccesoCierres(
                datos,
                'cerrar'
            )

        ).toThrow(/cambió/)

    }
)


// ==========================================
// SESIÓN FINALIZADA
// ==========================================

it('rechaza operaciones después de salir', () => {

    const datos = iniciar('admin')

    clearSession()


    expect(

        () => validarAccesoCierres(
            datos,
            'cerrar'
        )

    ).toThrow()

})