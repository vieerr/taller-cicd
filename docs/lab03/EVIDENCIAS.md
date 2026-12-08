# Laboratorio 03 — CI del backend Persona con GitHub Actions

Construcción y Evolución del Software · Sistema Bibliotecario · rama `desarrollo`

- Informe: [`informe/Taller2.4_CI_GitHub_Actions_Paspuel.pdf`](informe/Taller2.4_CI_GitHub_Actions_Paspuel.pdf)
- Workflow: [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) · Pruebas de integración: [`persona.integration.spec.ts`](../../backend/src/persona/persona.integration.spec.ts)
- Capturas: [`capturas/`](capturas/) · Salidas, logs de Actions y copia de la base de pruebas: [`salidas/`](salidas/)

## Cómo ejecutar (desde `backend`)

```bash
npm ci
npm run lint            # ESLint
npm run typecheck       # tsc --noEmit
npm run test:unit       # PersonaService (--runTestsByPath)
npm test -- --runInBand --coverage --collectCoverageFrom=src/persona/persona.service.ts --runTestsByPath src/persona/persona.service.spec.ts
npm test -- --runInBand --runTestsByPath src/rol/rol.service.spec.ts   # RolService
npm run build
# integración: PostgreSQL de pruebas en 127.0.0.1:5435 y DB_TEST_PASSWORD (ver .env.example)
npm run test:integration
```

## Resumen

| Etapa | Resultado | Capturas |
|---|---|---|
| Análisis estático (ESLint) | Detecta import, variable y parámetro sin uso y `prefer-const`; corregidos con `--fix` y manualmente | 02–07 |
| Análisis estático (tsc) | Detecta TS2345 en `persona.integration.spec.ts`; corregido con `toMatchObject({ ...dto })` | 08 |
| Pruebas y cobertura | 11 pruebas unitarias; `persona.service.ts` 95.65 % stmts / 87.5 % branch / 100 % funcs | 09–11, 17–18 |
| Workflow | `validar-backend` (Node 24) → `integracion-postgresql` (Node 24 + PostgreSQL 17) | 12–15, 30–32 |
| Artifact | `cobertura-persona` descargado desde GitHub | 14, 16–18 |
| Detección de fallo | Aserción incorrecta en C01 → pipeline rojo → restaurado | 19–20 |
| Base de pruebas | Contenedor exclusivo (5435), estructura de `persona` igual a desarrollo, datos aislados, copia con `pg_dump` | 21–23, 26–27 |
| Integración | I01 e I02 aprobados en local y en Actions; secreto `DB_TEST_PASSWORD` | 24–25, 28–29, 32 |
| Git | Commits en `desarrollo` con estado del pipeline | 33–34 |

## Ejecuciones en GitHub Actions

| Commit | Cambio | Resultado |
|---|---|---|
| `1eb3719` | Workflow inicial | ✅ [47109329961](https://github.com/vieerr/taller-cicd/actions/runs/47109329961) |
| `d39e560` | Aserción incorrecta temporal | ❌ [47109474629](https://github.com/vieerr/taller-cicd/actions/runs/47109474629) |
| `fefe4f9` | Aserción restaurada | ✅ [47109618867](https://github.com/vieerr/taller-cicd/actions/runs/47109618867) |
| `ed30e51` | Integración con PostgreSQL | ✅ [47109712569](https://github.com/vieerr/taller-cicd/actions/runs/47109712569) |
| `db69286` | Análisis estático en el pipeline (detecta TS2345) | ❌ [47115891149](https://github.com/vieerr/taller-cicd/actions/runs/47115891149) |
| `b9f1db5` | Error de tipos corregido | ✅ [47116020681](https://github.com/vieerr/taller-cicd/actions/runs/47116020681) |
| `a458aa2` | Variables sin uso y `let` sin reasignar | ❌ [47116404412](https://github.com/vieerr/taller-cicd/actions/runs/47116404412) |
| `f739538` | Hallazgos de ESLint corregidos | ✅ [47116573413](https://github.com/vieerr/taller-cicd/actions/runs/47116573413) |

## Actualización de la guía (v2)

| Cambio de la guía | Aplicado |
|---|---|
| `validar-backend` con Node 24 | `ci.yml` usa `node-version: '24'` en ambos jobs |
| Paso «Analisis estatico con ESLint» (`npm run lint`) | Paso propio en `validar-backend`, seguido de la verificación de tipos |
| Pruebas con `--runTestsByPath src/persona/persona.service.spec.ts` | En el paso de cobertura del workflow y en `scripts.test:unit` |

## Finalizar: protección de ramas, Pull Requests y versión v0.1.0

**Ruleset** `proteccion-pruebas-master` (Settings → Rules → Rulesets), activo y sin bypass, sobre `pruebas` y `master`:

- Restrict deletions.
- Require a pull request before merging (0 aprobaciones).
- Require status checks to pass: `validar-backend` e `integracion-postgresql`, con «Require branches to be up to date before merging».
- Block force pushes.

![Ruleset](capturas/34-ruleset.png)

**PR #1 `desarrollo` → `pruebas`.** Antes del merge se introdujo un fallo controlado en el servicio: `findAll` ordenado `DESC`, que hace fallar C04. El pipeline quedó rojo y GitHub rechazó el merge con «the base branch policy prohibits the merge» (`mergeStateStatus: BLOCKED`). Se revirtió el cambio, ambos jobs pasaron y el PR quedó `CLEAN`.

![Fallo controlado](capturas/35-fallo-controlado-diff.png)
![Merge bloqueado](capturas/36-pr-bloqueado.png)
![PR en verde](capturas/37-pr-verde.png)

**Validación en `pruebas`.** El merge disparó CI por `push` en `pruebas` y terminó en verde. Después se abrió el **PR #2 `pruebas` → `master`**, con ambos jobs aprobados.

![pruebas validada](capturas/38-pruebas-validada.png)

**Versión estable.** La ejecución de CI en `master` terminó con éxito y se creó la etiqueta anotada **`v0.1.0`** sobre ese commit: CRUD de Persona y Rol con pruebas unitarias, integración con PostgreSQL y CI.

![master y tag](capturas/39-master-y-tag.png)

| PR | Ramas | Resultado |
|---|---|---|
| [#1](https://github.com/vieerr/taller-cicd/pull/1) | `desarrollo` → `pruebas` | Bloqueado con el fallo controlado; mergeado tras el revert |
| [#2](https://github.com/vieerr/taller-cicd/pull/2) | `pruebas` → `master` | Mergeado con ambos checks en verde; etiquetado `v0.1.0` |
| [#3](https://github.com/vieerr/taller-cicd/pull/3) | `desarrollo` → `pruebas` | Pruebas de Rol en CI (20 pruebas unitarias); mergeado en verde |
| [#4](https://github.com/vieerr/taller-cicd/pull/4) | `pruebas` → `master` | Mergeado en verde; etiquetado `v0.2.0` |

**Segunda versión `v0.2.0`.** El job `validar-backend` ejecuta `persona.service.spec.ts` y `rol.service.spec.ts` (20 pruebas) y mide la cobertura de ambos servicios. Se siguió el mismo flujo: PR #3 a `pruebas`, CI en `pruebas`, PR #4 a `master`, CI en `master` y etiqueta anotada `v0.2.0`.

![PR #3](capturas/40-pr3-desarrollo-pruebas.png)
![pruebas y PR #4](capturas/41-pruebas-y-pr4.png)
![master y v0.2.0](capturas/42-master-tag-v020.png)

**CRUD de Rol** (`backend/src/rol/`): misma estructura que Persona, con pruebas unitarias R01–R10 (95.65 % de sentencias en `rol.service.ts`) y prueba HTTP contra PostgreSQL ([salida](salidas/rol-smoke.txt)): 201/200/409/400/404 según corresponde.

## Notas

- `jest.config.js` usa `rootDir: '.'` para que `--collectCoverageFrom=src/persona/persona.service.ts` coincida (con `rootDir: 'src'` la cobertura salía en 0 %).
- I02 espera `ConflictException`: `PersonaService` traduce el código 23505 de PostgreSQL a HTTP 409.
- En la guía, `docker exec biblioteca-postgres-tests` tiene una «s» de más; el contenedor es `biblioteca-postgres-test`.
