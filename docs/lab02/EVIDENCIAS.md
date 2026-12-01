# Laboratorio 02 — Pruebas unitarias de PersonaService con Jest

Construcción y Evolución del Software · Sistema Bibliotecario · rama `desarrollo`

- Archivo de pruebas: [`backend/src/persona/persona.service.spec.ts`](../../backend/src/persona/persona.service.spec.ts)
- Salidas completas de Jest: [`salidas/`](salidas/)
- Las pruebas se ejecutan **sin Docker, sin PostgreSQL y sin `npm run start:dev`**: el repositorio TypeORM se reemplaza por un mock.

## Cómo ejecutar

Requisitos: Node.js 20 o superior y npm. **No** hace falta Docker ni PostgreSQL para las pruebas unitarias.

```bash
git clone https://github.com/vieerr/taller-cicd.git
cd taller-cicd
git switch desarrollo
cd backend
npm install

npm test -- persona.service.spec.ts                    # suite de PersonaService (10 casos)
npm test -- persona.service.spec.ts --verbose          # lista cada caso C01–C10
npm test -- persona.service.spec.ts -t "C01|C06"       # solo C01 y C06 (cobertura inicial)
npm run test:cov -- persona.service.spec.ts            # con cobertura
npm test                                               # todas las pruebas unitarias
```

Reporte HTML de cobertura (después de `test:cov`):

```powershell
Start-Process .\coverage\lcov-report\index.html     # Windows / PowerShell
```
```bash
xdg-open coverage/lcov-report/index.html               # Linux
```

Levantar la API completa (Lab 01): desde la raíz `docker compose up -d` y luego, en `backend`, `npm run start:dev` (http://localhost:3000/persona).

## 1. Preparación del entorno

El CLI actual de NestJS genera el proyecto en **ESM** (`"type": "module"`, `module: nodenext`) y con **Vitest**. Como la guía exige Jest, se ajustó la configuración:

| Cambio | Motivo |
|---|---|
| `jest@29`, `ts-jest@29`, `@types/jest@29` y `@jest/globals@29` como devDependencies | Jest es la herramienta indicada en la guía. `@nestjs/testing` ya estaba instalado. |
| `backend/jest.config.js` con `ts-jest` y `useESM: true` | El proyecto es ESM: Jest debe transformar TypeScript como módulos ES. |
| Los scripts `test` y `test:cov` usan `node --experimental-vm-modules …/jest.js` | Jest requiere este flag para cargar módulos ES. |
| `moduleNameMapper` `'^(\.{1,2}/.*)\.js$' → '$1'` | En ESM con nodenext los imports relativos terminan en `.js` (`./entities/persona.entity.js`). El mapper permite que Jest resuelva el `.ts`. |
| `tsconfig.json`: `types: ["jest", "node"]` | Tipos de Jest en lugar de los de Vitest. |
| `coverage/` en `backend/.gitignore` | Indicado en el Paso 4 de la guía: el reporte no se versiona. |

Estado inicial de la rama y PostgreSQL detenido:

![Rama y estado](capturas/01-rama-estado.png)

![docker ps sin PostgreSQL](capturas/02-docker-ps.png)

**Ajuste del servicio:** la guía especifica un mock con `create`, `save`, `find`, `findOneBy` y `remove`. Por eso `PersonaService.findOne()` pasó a usar `findOneBy({ id_persona })` en lugar de `findOne({ where })`, y `update()` aplica los cambios con `Object.assign` en lugar de `repository.merge`. El comportamiento HTTP no cambia.

## Código de las pruebas

![Setup](capturas/17-spec-setup.png)
![C01–C05](capturas/18-spec-c01-c05.png)
![C06–C10](capturas/19-spec-c06-c10.png)

## 2. Matriz de casos (C01–C10)

Datos de ejemplo: `id_persona = '550e8400-e29b-41d4-a716-446655440000'`.

| Caso | Método | Escenario | Mock | Resultado esperado | Aserción principal |
|---|---|---|---|---|---|
| C01 | `create` | Registro correcto | `create` devuelve la entidad; `save` resuelve la entidad | Retorna la Persona creada | `create(dto)` y `save(entidad)` llamados; el retorno es igual a la entidad |
| C02 | `create` | Identificación duplicada | `save` rechaza con `QueryFailedError` y `code: '23505'` | Error 409 | `rejects.toThrow(ConflictException)` |
| C03 | `create` | Error inesperado de BD | `save` rechaza con `Error` genérico | Se propaga el mismo error | `rejects.toThrow(error)`; no se convierte en `ConflictException` |
| C04 | `findAll` | Listado de personas | `find` resuelve un arreglo | Retorna la lista | `find` llamado con `{ order: { nombres: 'ASC' } }` |
| C05 | `findOne` | UUID existente | `findOneBy` resuelve la entidad | Retorna la Persona | `findOneBy` llamado con `{ id_persona: id }` |
| C06 | `findOne` | UUID inexistente | `findOneBy` resuelve `null` | Error 404 | `rejects.toThrow(NotFoundException)` |
| C07 | `update` | Actualización correcta (teléfono) | `findOneBy` resuelve la entidad; `save` resuelve la entidad modificada | Retorna la Persona con el teléfono nuevo | `save` llamado con el teléfono actualizado |
| C08 | `update` | UUID inexistente | `findOneBy` resuelve `null` | Error 404 sin guardar | `rejects.toThrow(NotFoundException)`; `save` no llamado |
| C09 | `remove` | Eliminación correcta | `findOneBy` resuelve la entidad; `remove` resuelve | `{ mensaje: 'Persona eliminada', id_persona }` | `remove(entidad)` llamado; el retorno coincide |
| C10 | `remove` | UUID inexistente | `findOneBy` resuelve `null` | Error 404 sin eliminar | `rejects.toThrow(NotFoundException)`; `remove` no llamado |

Todas las pruebas siguen el patrón **AAA** (Arrange / Act / Assert). Los mocks se recrean en `beforeEach` para que un caso no contamine al siguiente.

## 3. Ejecución de la suite

```
PASS src/persona/persona.service.spec.ts
  PersonaService
    ✓ C01 create: registro correcto
    ✓ C02 create: identificación duplicada
    ✓ C03 create: error inesperado de BD
    ✓ C04 findAll: retorna lista
    ✓ C05 findOne: UUID existente
    ✓ C06 findOne: UUID inexistente
    ✓ C07 update: actualización correcta
    ✓ C08 update: UUID inexistente
    ✓ C09 remove: eliminación correcta
    ✓ C10 remove: UUID inexistente

Tests:       10 passed, 10 total
```

Se ejecutó con el contenedor `biblioteca-postgres` detenido (`docker ps` no lo lista).

![Suite Jest 10/10](capturas/03-jest-suite.png)

## 4. Cobertura: inicial frente a final (`persona.service.ts`)

| Medición | % Stmts | % Branch | % Funcs | % Lines | Líneas sin cubrir |
|---|---|---|---|---|---|
| Inicial (solo C01 y C06) | 39.13 | 50.00 | 42.85 | 36.36 | 20-26, 34-39, 47-63 |
| Final (C01–C10) | **95.65** | **87.50** | **100** | **95.45** | 56 |

Cobertura inicial (C01, C06):

![Cobertura inicial](capturas/04-cobertura-inicial.png)

Cobertura final (C01–C10):

![Cobertura final](capturas/05-cobertura-final.png)

Reporte HTML (`coverage/lcov-report`):

![lcov index](capturas/06-lcov-index.png)

![lcov persona.service.ts — línea 56 sin cubrir](capturas/07-lcov-persona-service.png)

**Interpretación**

- **Inicial:** C01 y C06 solo recorren el camino feliz de `create` y la rama `if (!persona)` de `findOne`. No se ejecutan `manejarError` (20-26), `findAll` ni el camino exitoso de `findOne` (34-39), ni `update` y `remove` (47-63).
- **Final:** se supera la meta del 80 % en sentencias y ramas. Las ramas de `manejarError` quedan cubiertas: C02 cubre el código `23505` y C03 cubre el error que se propaga.
- **Línea pendiente (56):** es el `catch` de `update` cuando `save` falla, por ejemplo al cambiar la identificación por una ya existente. Para llegar al 100 % haría falta un caso adicional (C11) donde `save` rechace con `23505` dentro de `update`.

## 5. Detección de regresiones: tres defectos controlados

Cada defecto se introdujo **temporalmente** y de uno en uno. Después se ejecutó `npm test -- persona.service.spec.ts` y se restauró el código original.

| Defecto | Cambio introducido | Pruebas fallidas | Causa |
|---|---|---|---|
| D1 | `findOne`: `throw new NotFoundException(...)` → `return null as unknown as Persona` | C06, C08, C10 | C06: la promesa se resuelve con `null`. C08: `Object.assign(null, dto)` lanza `TypeError`. C10: `remove` termina sin error. `update` y `remove` reutilizan `findOne`. |
| D2 | `manejarError`: `code === '23505'` → `code === '23503'` | C02 | La violación de unicidad ya no se reconoce: se propaga `QueryFailedError` (`Expected constructor: ConflictException`, `Received constructor: QueryFailedError`). |
| D3 | `remove`: se omite `await this.personaRepository.remove(persona)` | C09 | El servicio responde "Persona eliminada" sin borrar nada (`expect(repo.remove).toHaveBeenCalledWith(entidad)`, `Number of calls: 0`). |

**¿Otras pruebas podrían fallar?** Sí. Con D1 fallan también C08 y C10, porque un defecto en un método base se propaga a sus consumidores. D3 muestra además que verificar solo el valor de retorno no basta: la aserción sobre la llamada al mock es la que detecta el defecto.

### D1: `findOne` no lanza NotFoundException

![Diff D1](capturas/08-regresion-diff.png)
![D1 falla](capturas/09-regresion-falla.png)

### D2: código de error incorrecto

![Diff D2](capturas/12-defecto2-diff.png)
![D2 falla](capturas/13-defecto2-falla.png)

### D3: remove no elimina

![Diff D3](capturas/14-defecto3-diff.png)
![D3 falla](capturas/15-defecto3-falla.png)

### Restauración

`git diff -- src/persona/persona.service.ts` vacío y la suite otra vez en `10 passed` ([salidas](salidas/)).

![Restaurado](capturas/16-restaurado-final.png)

## 6. Registro del uso de asistente de IA

**Herramienta:** Claude Code (Anthropic), asistente de IA en la terminal. Cumple el rol que la guía asigna a Codex: apoyar el análisis, el diseño de casos y la revisión. La evidencia válida es la ejecución de Jest (secciones 3 a 5).

**Criterio de uso:** consultas puntuales sobre el código real del proyecto. Cada respuesta se contrastó ejecutando Jest y `tsc --noEmit` antes de aceptarla.

### 6.1 Prompts y respuestas

| # | Prompt (consulta) | Respuesta obtenida (resumen) | Verificación / decisión |
|---|---|---|---|
| P1 | *"Analiza `backend/src/persona/persona.service.ts` y su prueba actual. Entrega la matriz de casos C01 y C02 indicando identificador, método, escenario, mock, resultado esperado y aserción principal. Considera escenarios positivos y negativos. Usa el comportamiento real del archivo, sin inventar métodos. No modifiques archivos."* | C01: `create` correcto (`create` devuelve la entidad, `save` la resuelve; se verifica que ambos se llamen y el retorno). C02: `create` con identificación duplicada (`save` rechaza `QueryFailedError` con `code '23505'`; se espera `ConflictException`). | Aceptado. C02 se basa en `manejarError()`, que existe en el servicio: no es un método inventado. |
| P2 | *"Con el mismo criterio, propone C03 a C10 cubriendo los cinco métodos públicos. Por cada método incluye al menos un caso exitoso y uno fallido, si el código tiene esa rama. Indica qué rama del servicio ejercita cada caso."* | C03 error genérico de BD (rama `throw error` de `manejarError`), C04 `findAll` con orden, C05/C06 `findOne` existente e inexistente, C07/C08 `update`, C09/C10 `remove`. Advirtió que `findAll` no tiene camino de error propio. | Aceptado con ajuste: en C08 y C10 se agregó la aserción de que `save` y `remove` **no** se llaman, para evitar falsos positivos. |
| P3 | *"La guía define el mock con `create`, `save`, `find`, `findOneBy` y `remove`, pero el servicio usa `findOne({ where })` y `merge`. ¿Qué pasa si uso ese mock tal cual?"* | El servicio llamaría a métodos que no existen en el mock (`findOne`, `merge`). C05–C10 fallarían con `TypeError: ... is not a function`, por un desajuste entre el mock y el código y no por un defecto real. Propuso dos salidas: ampliar el mock o alinear el servicio a `findOneBy`. | **Decisión 1:** alinear el servicio (`findOneBy({ id_persona })` y `Object.assign`). Respeta el mock de la guía y no cambia el comportamiento HTTP, como se comprobó con las pruebas del Lab 01. |
| P4 | *"El proyecto tiene `"type": "module"` y `module: nodenext`. ¿Qué configuración mínima de Jest necesito para que lea los imports `./persona.service.js` en TypeScript?"* | `ts-jest` con `useESM: true`, `extensionsToTreatAsEsm: ['.ts']`, `moduleNameMapper` que quite el `.js` de las rutas relativas, ejecución con `node --experimental-vm-modules` e importar `jest` desde `@jest/globals`. | **Decisión 2:** se mantuvo ESM en lugar de convertir el proyecto a CommonJS (la guía pide revisar CJS/ESM antes de instalar). Es el cambio más pequeño. Comprobado: la suite corre y `tsc --noEmit` queda limpio. |
| P5 | *"El ejemplo de la guía importa `./entities/persona.entity` sin extensión. ¿Compila así en este proyecto?"* | No: con `nodenext`, TypeScript exige la extensión en imports relativos de ESM (error TS2835). Se debe escribir `./entities/persona.entity.js`. | Aceptado: todos los imports del spec usan `.js`. |
| P6 | *"`jest.fn()` importado de `@jest/globals` me da errores de tipo al usar `mockResolvedValue`. ¿Cómo lo tipo sin usar `any` en todo el archivo?"* | Declarar `type AnyFn = (...args: any[]) => any` y crear los mocks con `jest.fn<AnyFn>()`. El repositorio simulado se tipa como `{ create: jest.Mock<AnyFn>; ... }`. | Aceptado. El `any` queda en un solo alias en lugar de repetirse en cada mock. |
| P7 | *"En C07 actualizo el teléfono con `Object.assign`. ¿Puede eso contaminar otras pruebas si reutilizo `personaEjemplo`?"* | Sí. `Object.assign` modifica el objeto recibido y `findOneBy` devolvería la misma referencia compartida. Recomendó entregar una copia por prueba (`{ ...personaEjemplo }`) y recrear los mocks en `beforeEach`. | **Decisión 3:** copia por prueba. Verificado: la suite pasa en cualquier orden. |
| P8 | *"El reporte marca sin cubrir la línea 56 con 87.5 % de ramas. ¿Qué camino falta y vale la pena cubrirlo?"* | La línea 56 es el `catch` de `update` cuando `save` falla, por ejemplo al cambiar la identificación por una existente. Faltaría un C11 donde `save` rechace con `23505` dentro de `update`. | No se agregó C11, porque la guía fija 10 casos y la meta del 80 % ya se cumple. Queda documentado en la sección 4 como mejora. |
| P9 | *"Propón tres defectos controlados distintos en `PersonaService` y predice qué casos deberían detectar cada uno."* | D1 (`findOne` sin excepción) → C06, C08, C10. D2 (código de error incorrecto) → C02. D3 (`remove` omitido) → C09. | Predicción confirmada al ejecutar Jest (sección 5). |

### 6.2 Decisiones técnicas justificadas

1. **Alinear el servicio al mock de la guía (P3).** Con un mock que no refleja la API usada por el servicio, las pruebas fallan por la configuración y no por defectos reales. Se eligió `findOneBy`, que además es la forma idiomática de TypeORM para buscar por un campo.
2. **Mantener ESM y configurar Jest para ESM (P4, P5).** Convertir el proyecto a CommonJS habría cambiado la compilación y el arranque del backend ya probado en el Lab 01. La configuración ESM solo afecta a las pruebas.
3. **Aislar los datos entre casos (P7).** Las copias por prueba y los mocks nuevos en `beforeEach` garantizan que cada caso sea independiente, que es una condición de las pruebas unitarias.

### 6.3 Interpretación

El asistente ayudó sobre todo a anticipar problemas de configuración (ESM, tipado y desajuste del mock) y a razonar qué pruebas detectarían la regresión. Ninguna respuesta se aceptó sin ejecutar Jest. En la fila P2 se corrigió la propuesta inicial agregando aserciones negativas (`not.toHaveBeenCalled`) en C08 y C10.

## 7. Versionamiento

- Commit en la rama `desarrollo`, sin promover a `pruebas` ni a `master`.
- Repositorio: https://github.com/vieerr/taller-cicd/tree/desarrollo
- Hash del commit: ver `git log -1 --format=%H desarrollo`.

![git log y remoto](capturas/11-git-log.png)
