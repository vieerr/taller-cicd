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
npm run test:unit -- --coverage --collectCoverageFrom=src/persona/persona.service.ts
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
| Workflow | `validar-backend` (Node 22) → `integracion-postgresql` (Node 24 + PostgreSQL 17) | 12–15, 30–32 |
| Artifact | `cobertura-persona` descargado desde GitHub | 14, 16–18 |
| Detección de fallo | Aserción incorrecta en C01 → pipeline rojo → restaurado | 19–20 |
| Base de pruebas | Contenedor exclusivo (5435), estructura de `persona` igual a desarrollo, datos aislados, copia con `pg_dump` | 21–23, 26–27 |
| Integración | I01 e I02 aprobados en local y en Actions; secreto `DB_TEST_PASSWORD` | 24–25, 28–29, 32 |
| Git | Commits en `desarrollo` con estado del pipeline | 33–34 |

## Ejecuciones en GitHub Actions

| Commit | Cambio | Resultado |
|---|---|---|
| `12a33da` | Workflow inicial | ✅ [47109329961](https://github.com/vieerr/taller-cicd/actions/runs/47109329961) |
| `60233fd` | Aserción incorrecta temporal | ❌ [47109474629](https://github.com/vieerr/taller-cicd/actions/runs/47109474629) |
| `ed7f6a8` | Aserción restaurada | ✅ [47109618867](https://github.com/vieerr/taller-cicd/actions/runs/47109618867) |
| `ca81fa7` | Integración con PostgreSQL | ✅ [47109712569](https://github.com/vieerr/taller-cicd/actions/runs/47109712569) |
| `dc7fcfb` | Análisis estático en el pipeline (detecta TS2345) | ❌ [47115891149](https://github.com/vieerr/taller-cicd/actions/runs/47115891149) |
| `308e939` | Error de tipos corregido | ✅ [47116020681](https://github.com/vieerr/taller-cicd/actions/runs/47116020681) |
| `25c2550` | Variables sin uso y `let` sin reasignar | ❌ [47116404412](https://github.com/vieerr/taller-cicd/actions/runs/47116404412) |
| `c5eb727` | Hallazgos de ESLint corregidos | ✅ [47116573413](https://github.com/vieerr/taller-cicd/actions/runs/47116573413) |

## Notas

- `jest.config.js` usa `rootDir: '.'` para que `--collectCoverageFrom=src/persona/persona.service.ts` coincida (con `rootDir: 'src'` la cobertura salía en 0 %).
- I02 espera `ConflictException`: `PersonaService` traduce el código 23505 de PostgreSQL a HTTP 409.
- En la guía, `docker exec biblioteca-postgres-tests` tiene una «s» de más; el contenedor es `biblioteca-postgres-test`.
