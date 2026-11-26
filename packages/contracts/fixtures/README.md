# Fixtures sintéticos

Datos ficticios para pruebas de los incrementos I1 e I2. Ningún archivo
contiene datos reales, personales, contraseñas, tokens ni claves.

- `clientes.json`: dos clientes ficticios y sus usuarios de prueba. Los
  correos usan el dominio reservado `example.test`.
- `cliente-a.json` y `cliente-b.json`: catálogos de la campaña `2026-2027` y
  órdenes de cada cliente, con la forma de los contratos de
  `packages/contracts/src/index.ts`.

Reglas que cumplen los fixtures y que comprueba `test/fixtures.test.ts`:

1. IDs numéricos como cadenas; UUID para usuarios y clientes.
2. Cada orden referencia solo campos, lotes, cultivos, labores e insumos de
   su propio cliente. El único insumo compartido es `6900` (público).
3. Campos, lotes, cultivos, labores y órdenes no se repiten entre clientes.
4. El número de orden es único por campo y campaña, como en el prototipo.
5. Hay un campo sin órdenes (`1002`) para probar resultados vacíos.
6. Una orden de otra campaña (`8003`, `2025-2026`) para probar filtros.

Limitaciones: el esquema real puede tener insumos públicos con más de un
cliente y reglas de visibilidad que aún no están verificadas (A2). Estos
fixtures modelan lo que el contrato necesita, no la base real.
