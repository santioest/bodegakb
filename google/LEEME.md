# Sincronización con Google Sheets

1. Crea una hoja de cálculo nueva en Google Drive (por ejemplo "Bodega KB · registros").
2. Menú **Extensiones → Apps Script**. Borra lo que aparece y pega todo `Codigo.gs`.
3. Cambia `CLAVE` por una palabra que solo conozca el personal. Guarda.
4. **Implementar → Nueva implementación →** tipo **Aplicación web**.
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Autoriza los permisos que pide Google.
5. Copia la URL que termina en `/exec`. Esa dirección se pone en `DEFAULT_SYNC` del catálogo.
6. En cada iPad: **Respaldo → Sincronización entre iPads**, escribe la clave y toca **Conectar y sincronizar**.

La hoja `registros` se crea sola. La columna "resumen" es para leer; la columna "datos" no se edita.
Si cambias el código, usa **Implementar → Administrar implementaciones → Editar → Nueva versión** para que la URL no cambie.
