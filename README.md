# Barbechando

## Supabase local con Docker Sandboxes

El entorno local usa Docker Sandboxes (SBX), cuyo Docker es independiente
de WSLC. No requiere instalar PostgreSQL, Docker Desktop ni Supabase CLI en
Windows. Los siguientes comandos se ejecutan en PowerShell desde este
directorio.

Crear el sandbox una sola vez:

```powershell
sbx create --name barbechando-dev --cpus 2 --memory 4g shell .
sbx ports barbechando-dev --publish 127.0.0.1:54321:54321 --publish 127.0.0.1:54322:54322 --publish 127.0.0.1:54323:54323 --publish 127.0.0.1:54324:54324
```

Iniciar Supabase local:

```powershell
sbx exec barbechando-dev bash -lc "npx --yes supabase@3.4.0 start"
```

La primera vez se descargan la CLI y las imágenes dentro del sandbox. Si
`npx` informa que falta `/usr/local/share/npm-global/lib`, ejecutar una vez:

```powershell
sbx exec barbechando-dev bash -lc "mkdir -p /usr/local/share/npm-global/lib"
```

Servicios publicados solamente en el equipo local:

- Studio: http://127.0.0.1:54323
- API: http://127.0.0.1:54321
- PostgreSQL: `127.0.0.1:54322`
- Correo de pruebas: http://127.0.0.1:54324

Para consultar las credenciales locales, ejecutar
`sbx exec barbechando-dev bash -lc "npx --yes supabase@3.4.0 status"`.
No publicar la salida: incluye claves locales.

Para detener el sandbox sin eliminar sus datos:

```powershell
sbx stop barbechando-dev
```

Para volver a iniciarlo, ejecutar nuevamente el comando `supabase start`.
No eliminar el sandbox para detenerlo: al eliminarlo también se eliminan sus
contenedores y volúmenes internos. Los puertos configurados se conservan entre
reinicios.

**Importante:** la base local todavía está vacía de tablas de la aplicación.
`Schema.sql` es una referencia incompleta, no una migración ejecutable.
El prototipo `index.html` sigue apuntando a Supabase remoto; abrirlo no lo
conecta automáticamente a la base local.

## Exportar el esquema existente

En Supabase, abrir el proyecto y usar **Connect** para obtener la cadena de
conexión de la base de datos. Usar la conexión directa o, si no hay conectividad
IPv6, el *session pooler*. Usar una cuenta autorizada para leer el esquema.
No compartir la cadena ni la contraseña.

Abrir una shell en el sandbox:

```powershell
sbx exec -it barbechando-dev bash
```

Dentro de esa shell, pegar la cadena cuando se solicite; no se mostrará en
pantalla. El comando exporta solo el esquema `public`, sin registros:

```bash
read -r -s -p "Cadena de conexión: " DATABASE_URL; echo
npx --yes supabase@3.4.0 db dump --remote="$DATABASE_URL" --schema public --file schema-remoto.sql
unset DATABASE_URL
```

El archivo se crea en el directorio del proyecto y está excluido de Git.
La URL puede ser visible temporalmente para procesos locales mientras se
ejecuta el volcado. Si falla la conexión, comprobar la red y los permisos
del sandbox sin desactivar sus protecciones.

Revisar el archivo antes de compartirlo: funciones, comentarios o definiciones
podrían contener información sensible. El volcado de `public` incluye
definiciones y políticas de ese esquema, pero no sustituye la revisión de
esquemas adicionales, configuración de Auth, Storage, extensiones ni Edge
Functions. No ejecutarlo en producción ni importarlo sin revisar sus
dependencias y compatibilidad con el Supabase local.
