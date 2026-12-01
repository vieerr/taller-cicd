# Laboratorio 02 — Pruebas unitarias de PersonaService con Jest

Construcción y Evolución del Software · Sistema Bibliotecario · rama `desarrollo`

- Archivo de pruebas: [`backend/src/persona/persona.service.spec.ts`](../../backend/src/persona/persona.service.spec.ts)
- Salidas completas de Jest: [`salidas/`](salidas/)
- Las pruebas se ejecutan **sin Docker, sin PostgreSQL y sin `npm run start:dev`**: el repositorio TypeORM se reemplaza por un mock.

## Cómo ejecutar

```bash
cd backend
npm test -- persona.service.spec.ts          # suite de PersonaService
npm run test:cov -- persona.service.spec.ts  # con cobertura → backend/coverage/lcov-report/index.html
```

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

**Ajuste del servicio:** la guía especifica un mock con `create`, `save`, `find`, `findOneBy` y `remove`. Por eso `PersonaService.findOne()` pasó a usar `findOneBy({ id_persona })` en lugar de `findOne({ where })`, y `update()` aplica los cambios con `Object.assign` en lugar de `repository.merge`. El comportamiento HTTP no cambia.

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

## 4. Cobertura: inicial frente a final (`persona.service.ts`)

| Medición | % Stmts | % Branch | % Funcs | % Lines | Líneas sin cubrir |
|---|---|---|---|---|---|
| Inicial (solo C01 y C06) | 39.13 | 50.00 | 42.85 | 36.36 | 20-26, 34-39, 47-63 |
| Final (C01–C10) | **95.65** | **87.50** | **100** | **95.45** | 56 |

**Interpretación**

- **Inicial:** C01 y C06 solo recorren el camino feliz de `create` y la rama `if (!persona)` de `findOne`. No se ejecutan `manejarError` (20-26), `findAll` ni el camino exitoso de `findOne` (34-39), ni `update` y `remove` (47-63).
- **Final:** se supera la meta del 80 % en sentencias y ramas. Las ramas de `manejarError` quedan cubiertas: C02 cubre el código `23505` y C03 cubre el error que se propaga.
- **Línea pendiente (56):** es el `catch` de `update` cuando `save` falla, por ejemplo al cambiar la identificación por una ya existente. Para llegar al 100 % haría falta un caso adicional (C11) donde `save` rechace con `23505` dentro de `update`.

## 5. Detección de una regresión

**Defecto controlado** en `findOne()` ([diff](salidas/regresion.diff)):

```diff
     if (!persona) {
-      throw new NotFoundException(`Persona con id ${id} no encontrada`);
+      // ÚNICAMENTE para provocar el defecto del ejercicio
+      return null as unknown as Persona;
     }
```

**Resultado:** 3 pruebas fallan y 7 pasan ([salida completa](salidas/regresion.txt)).

| Caso | Falla | Causa |
|---|---|---|
| C06 | `Received promise resolved instead of rejected` | `findOne` ya no lanza `NotFoundException`: resuelve `null`. |
| C08 | `Expected constructor: NotFoundException` / `Received constructor: TypeError: Cannot convert undefined or null to object` | `update` llama a `findOne`, recibe `null` y `Object.assign(null, dto)` lanza `TypeError`. |
| C10 | `Received promise resolved instead of rejected` | `remove` llama a `findOne`, recibe `null` y termina "eliminando" sin error. |

**¿Otras pruebas podrían fallar?** Sí. Además de C06 fallan C08 y C10, porque `update` y `remove` reutilizan `findOne`. Un defecto en un método base se propaga a sus consumidores, y las pruebas lo detectan aunque no apunten directamente al método modificado.

**Restauración:** se restableció la línea original. `git diff -- src/persona/persona.service.ts` no muestra el defecto y Jest vuelve a mostrar `Tests: 10 passed, 10 total` ([salida](salidas/restaurado.txt)).

## 6. Registro del uso de Codex

> **Pendiente de completar por el estudiante.** Codex no está instalado en este equipo. La sección debe llenarse con las respuestas reales de Codex.

Prompt base de la guía:

```
Analiza backend/src/persona/persona.service.ts y su prueba actual.
Entrega la matriz de casos C01 y C02 indicando: identificador del caso, método,
escenario de prueba, mock, resultado esperado y aserción principal.
Considera escenarios positivos y negativos.
Utiliza el comportamiento real del archivo, sin inventar métodos.
No modifiques archivos ni generes código de implementación todavía.
```

| # | Prompt | Respuesta de Codex (resumen) | Decisión / corrección aplicada |
|---|---|---|---|
| 1 | | | |
| 2 | | | |

Decisiones técnicas que pueden justificarse en esta sección:

1. **Imports con `.js` en el spec.** El ejemplo de la guía importa `./entities/persona.entity` sin extensión. En este proyecto ESM (nodenext) eso no compila, así que se usan los imports con `.js` y el `moduleNameMapper`.
2. **Mock alineado con la guía (`findOneBy`).** Si el servicio usara `findOne({ where })`, el mock de la guía no lo interceptaría y C05/C06 llamarían a un método inexistente. Por eso se ajustó el servicio.
3. **Copias del objeto de ejemplo por prueba (`{ ...personaEjemplo }`).** `update` muta la entidad con `Object.assign`; sin copias, C07 alteraría los datos de las pruebas siguientes.

## 7. Versionamiento

- Commit en la rama `desarrollo`, sin promover a `pruebas` ni a `master`.
- Repositorio: https://github.com/vieerr/taller-cicd/tree/desarrollo
- Hash del commit: ver `git log -1 --format=%H desarrollo`.
