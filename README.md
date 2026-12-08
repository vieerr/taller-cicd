# Sistema Bibliotecario

Laboratorio 01 de Construcción y Evolución del Software: modelo de datos y primer CRUD REST (módulo `persona`) de un sistema bibliotecario.

## Stack

- NestJS 11
- TypeORM
- PostgreSQL 17 en Docker

## Estructura

```
backend/              API NestJS
database/01_schema.sql  Esquema de la base de datos
docker-compose.yml    Servicio PostgreSQL
```

## Ramas

- `master`
- `pruebas`
- `desarrollo`

## Modelo de datos (reglas del DER)

- Persona no es Usuario: son entidades distintas.
- Usuario 1:1 Persona, relación obligatoria.
- Usuario N:M Rol mediante `usuario_rol`, con `UNIQUE(id_usuario, id_rol)`.
- Libro 1:N Ejemplar.
- Préstamo(Usuario, Ejemplar).
- Reserva(Usuario, Libro).

## Puesta en marcha

```bash
cp .env.example .env
docker compose up -d

# Solo la primera vez: crear el esquema
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db < database/01_schema.sql

cd backend && npm install && npm run start:dev
```

## Endpoints `/persona`

| Método | Ruta           | Descripción            | Códigos          |
|--------|----------------|------------------------|------------------|
| POST   | `/persona`     | Crear persona          | 201, 400, 409    |
| GET    | `/persona`     | Listar personas        | 200              |
| GET    | `/persona/:id` | Obtener una persona    | 200, 404         |
| PATCH  | `/persona/:id` | Actualizar una persona | 200, 400, 404, 409 |
| DELETE | `/persona/:id` | Eliminar una persona   | 200, 404         |

## Pruebas

Ejemplos con `curl` (bash). Ajuste los campos según el DTO de persona.

```bash
# Crear
curl -X POST http://localhost:3000/persona \
  -H "Content-Type: application/json" \
  -d '{"nombres":"Ana","apellidos":"Perez","identificacion":"1720856433","correo":"ana.prueba@example.com","telefono":"0991234567"}'

# Listar
curl http://localhost:3000/persona

# Obtener por id
curl http://localhost:3000/persona/1

# Actualizar
curl -X PATCH http://localhost:3000/persona/1 \
  -H "Content-Type: application/json" \
  -d '{"telefono":"0989898980"}'

# Eliminar
curl -X DELETE http://localhost:3000/persona/1
```

Los ejemplos con `Invoke-RestMethod` de PowerShell incluidos en la guía también funcionan.

## Credenciales provisionales

| Rol      | Correo               | Contraseña   |
|----------|----------------------|--------------|
| Operador | admin@example.com    | Admin12345   |
| Cliente  | cliente@example.com  | Cliente123   |

Nota: aún no están implementadas; se prevén para el módulo `usuario`.

## Próximos incrementos

- CRUD de `rol`, `usuario` y `usuario_rol`.
- Frontend con React y Vite.
- CI/CD.
