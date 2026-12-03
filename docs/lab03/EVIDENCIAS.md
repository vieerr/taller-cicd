# Laboratorio 03 — CI del backend Persona con GitHub Actions

Construcción y Evolución del Software · Sistema Bibliotecario · rama `desarrollo`

- Workflow: [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
- Pruebas de integración: [`backend/src/persona/persona.integration.spec.ts`](../../backend/src/persona/persona.integration.spec.ts)
- Informe PDF: [`informe/Taller2.4_CI_GitHub_Actions_Paspuel.pdf`](informe/Taller2.4_CI_GitHub_Actions_Paspuel.pdf) (fuente: [`informe/informe.html`](informe/informe.html))
- Capturas: [`capturas/`](capturas/) — generadas a partir de la salida real de cada comando (`gh run view` consulta las mismas ejecuciones de la pestaña Actions)
- Salidas locales y logs completos de GitHub Actions: [`salidas/`](salidas/)

## Cómo ejecutar

Desde `backend`:

```bash
npm ci
npm run lint                     # ESLint + typescript-eslint
npm run test:unit                # pruebas unitarias (sin base de datos)
npm run build
```

Pruebas de integración (requieren PostgreSQL de pruebas en el puerto 5435). `DB_TEST_PASSWORD` se define en el `.env` de la raíz (ver `.env.example`):

```powershell
# Windows / PowerShell, desde la raíz
$env:DB_TEST_PASSWORD = (Get-Content .env | Where-Object { $_ -like 'DB_TEST_PASSWORD=*' }) -replace '^DB_TEST_PASSWORD=', ''
docker run --name biblioteca-postgres-test -e POSTGRES_USER=biblioteca_test -e "POSTGRES_PASSWORD=$env:DB_TEST_PASSWORD" -e POSTGRES_DB=biblioteca_test_db -p 127.0.0.1:5435:5432 -d postgres:17
docker exec biblioteca-postgres-test pg_isready -U biblioteca_test -d biblioteca_test_db
cd backend
npm run test:integration
```

```bash
# Linux / bash, desde la raíz
export DB_TEST_PASSWORD=$(grep '^DB_TEST_PASSWORD=' .env | sed 's/^DB_TEST_PASSWORD=//')
docker start biblioteca-postgres-test
cd backend && npm run test:integration
```

![Estado inicial](capturas/01-estado-inicial.png)

## 1. Análisis estático

Se instalaron `eslint`, `@eslint/js` y `typescript-eslint` y se creó `backend/eslint.config.mjs` con la configuración de la guía. El script `lint` usaba `oxlint`; ahora es `eslint "src/**/*.ts"`.

| Análisis | Resultado |
|---|---|
| `npx eslint src/persona/persona.service.ts` | Sin problemas |
| `npx eslint "src/**/*.ts"` (inicial) | 2 errores `@typescript-eslint/no-explicit-any` en `persona.service.spec.ts:11` |
| `npm run lint` (final) | Sin problemas |

Los dos errores provienen del tipo `AnyFn` que se usa en los mocks del repositorio: cada caso de prueba define un valor de retorno distinto, así que la firma genérica es intencional. Se desactivó la regla **solo en esa línea** con un comentario que explica el motivo. Salida: [`salidas/lint.txt`](salidas/lint.txt).

![Instalación y configuración](capturas/02-eslint-instalacion.png)

![Análisis inicial](capturas/03-eslint-analisis-inicial.png)

![Lint final](capturas/04-eslint-lint-final.png)

## 2. Verificación local de pruebas y compilación

Con el comando de la guía (`--collectCoverageFrom=src/persona/persona.service.ts`), la cobertura salía en **0 %**: `jest.config.js` tenía `rootDir: 'src'`, por lo que la ruta `src/persona/...` no coincidía con ningún archivo. Se cambió a `rootDir: '.'` con `roots: ['<rootDir>/src']` (el reporte queda en `backend/coverage/`, que es la ruta que sube el workflow).

| Archivo | % Stmts | % Branch | % Funcs | % Lines |
|---|---|---|---|---|
| `persona.service.ts` | 95.65 | 87.5 | 100 | 95.45 |

`npm ci`, 11/11 pruebas unitarias y `npm run build` correctos. Salidas: [`test-unit.txt`](salidas/test-unit.txt), [`build.txt`](salidas/build.txt).

![Cobertura 0 % antes del ajuste](capturas/06-cobertura-cero-rootdir.png)

![Ajuste de jest.config.js](capturas/06b-jest-config-rootdir.png)

![Verificación local](capturas/05-verificacion-local.png)

## 3. Workflow de GitHub Actions

![ci.yml inicial](capturas/07-ci-yml-validar-backend.png)

Disparadores: `push` a `desarrollo`, `pruebas` y `master`; `pull_request` hacia `pruebas` y `master`; `workflow_dispatch`. Permisos mínimos (`contents: read`).

| Job | Runner | Node | Pasos |
|---|---|---|---|
| `validar-backend` | ubuntu-latest | 22 | checkout → setup-node (caché npm) → `npm ci` → pruebas unitarias con cobertura → `npm run build` → artifact `cobertura-persona` (`if: always()`) |
| `integracion-postgresql` | ubuntu-latest + service `postgres:17` | 24 | `needs: validar-backend` → checkout → setup-node → `npm ci` → `npm run test:integration` |

## 4. Ejecuciones en GitHub

El primer `git push` fue rechazado porque el token de `gh` no tenía el permiso `workflow` (necesario para crear archivos en `.github/workflows/`). Se resolvió con `gh auth refresh -h github.com -s workflow`.

![Commits publicados](capturas/08-commit-push.png)

| # | Commit | Cambio | Resultado | Ejecución |
|---|---|---|---|---|
| 1 | `12a33da` | Primer workflow (Jest + build + cobertura) | ✅ success | [47109329961](https://github.com/vieerr/taller-cicd/actions/runs/47109329961) |
| 2 | `60233fd` | Aserción incorrecta temporal en C01 | ❌ failure | [47109474629](https://github.com/vieerr/taller-cicd/actions/runs/47109474629) |
| 3 | `ed7f6a8` | Aserción restaurada | ✅ success | [47109618867](https://github.com/vieerr/taller-cicd/actions/runs/47109618867) |
| 4 | `ca81fa7` | Pruebas unitarias/integración separadas + job PostgreSQL | ✅ success (2 jobs) | [47109712569](https://github.com/vieerr/taller-cicd/actions/runs/47109712569) |
| 5 | `e5fda75` | Evidencias | ✅ success (2 jobs) | [47110112194](https://github.com/vieerr/taller-cicd/actions/runs/47110112194) |

Los logs completos de cada ejecución están en [`salidas/ci-0*.log`](salidas/). GitHub enmascara el secreto como `***`.

### Ejecución 1 — pipeline verde

Todos los pasos de `validar-backend` en `success`. El artifact `cobertura-persona` se descargó (`clover.xml`, `coverage-final.json`, `lcov.info`, `lcov-report/`) y reporta la misma cobertura que la ejecución local (95.65 % de sentencias).

![Ejecuciones del workflow](capturas/09-actions-lista.png)

![Ejecución 1 en verde](capturas/10-run1-verde.png)

![Descarga del artifact](capturas/11-artifact-descarga.png)

![lcov-report del artifact](capturas/12-artifact-lcov-index.png)

![persona.service.ts en el artifact](capturas/13-artifact-lcov-persona-service.png)

### Ejecución 2 — detección de fallo

En C01 se cambió `expect(repo.create).toHaveBeenCalledWith(dto)` por `expect(repo.create).toHaveBeenCalledTimes(2)`:

```
Expected number of calls: 2
Received number of calls: 1
Tests:       1 failed, 10 passed, 11 total
```

| Paso | Resultado |
|---|---|
| Pruebas Jest y cobertura de PersonaService | failure |
| Compilar backend NestJS | skipped |
| Guardar reporte de cobertura | success (por `if: always()`) |

El commit siguiente (`ed7f6a8`) revierte la aserción y el pipeline vuelve a verde.

![Diff del defecto](capturas/14-defecto-diff.png)

![Ejecución 2 en rojo](capturas/15-run2-rojo.png)

![Ejecución 3 restaurada](capturas/16-run3-restaurado.png)

## 5. Pruebas de integración con PostgreSQL

- Base de datos exclusiva para pruebas: contenedor `biblioteca-postgres-test` (`postgres:17`, `127.0.0.1:5435`, usuario `biblioteca_test`, base `biblioteca_test_db`).
- `DB_TEST_PASSWORD` se generó aleatoriamente, se guardó en el `.env` de la raíz (no versionado) y se registró como **secreto del repositorio** en GitHub. `.env.example` documenta la variable.
- Scripts nuevos, sin eliminar `test`:
  - `test:unit` → `npm test -- --runInBand --testPathIgnorePatterns=persona.integration.spec.ts`
  - `test:integration` → `npm test -- --runInBand --runTestsByPath src/persona/persona.integration.spec.ts`

| Caso | Descripción | Local | CI |
|---|---|---|---|
| I01 | Guarda una persona en PostgreSQL y la recupera | ✅ | ✅ |
| I02 | Rechaza una identificación duplicada | ✅ | ✅ |

**Ajuste en I02.** El archivo de la guía esperaba el error crudo de PostgreSQL (`driverError.code === '23505'`). Al ejecutarlo tal cual falló:

```
- Expected: { driverError: { code: '23505' } }
+ Received: [ConflictException: La identificación ya está registrada]
```

Desde el Lab 01, `PersonaService` traduce el código `23505` a `ConflictException` (HTTP 409). Por eso I02 ahora espera `ConflictException`. Sigue validando la restricción `UNIQUE` real de la base de datos y, además, verifica que el servicio la maneja. También se cambiaron los imports relativos a `.js` (el proyecto es ESM).

**Nota sobre la guía:** el comando `docker exec biblioteca-postgres-tests pg_isready ...` tiene el nombre del contenedor con una "s" de más; el contenedor creado es `biblioteca-postgres-test`.

Salida local: [`test-integration.txt`](salidas/test-integration.txt).

![PostgreSQL de pruebas](capturas/17-postgres-pruebas.png)

![Spec de integración (1)](capturas/18a-integration-spec.png)

![Spec de integración (2)](capturas/18b-integration-spec.png)

![Versión de la guía: falla I02](capturas/19-integracion-version-guia.png)

![Ajuste de I02](capturas/20-integracion-ajuste-i02.png)

![Scripts unit/integration](capturas/21-scripts-unit-integration.png)

### Ejecución 4 — dos jobs en verde

`integracion-postgresql` se ejecuta después de `validar-backend` (`needs`), levanta el service container con health check `pg_isready` y ejecuta I01 e I02 con Node 24.

![Secreto y job de integración](capturas/22-secreto-y-job-integracion.png)

![Ejecución 4 con dos jobs](capturas/23-run4-integracion.png)

![Historial final](capturas/24-git-log-final.png)
