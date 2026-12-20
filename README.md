# podcastfm
Prototipo en HTML y CSS de una plataforma de podcast FM

# Instalación

Actualiza las librerías de node

Instala gulp-cli, si no lo tienes instalado
```bash
npm install --global gulp-cli
```

# gulpfile.mjs
Se ha actualizado tanto la extensión del gulpfile como las librerías que utiliza, para adaptarlo a las nuevas versiones de NodeJS.
En concreto, la librería gulp-avif ya no funcionaba con NodeJS 26, pues está abandonada desde hace unos años.
Ahora se utiliza la librería sharp para comprimir los tres formatos de imagen, librería que, además, comprime y convierte mucho más rápido que las anteriores.
También se ha añadido la función estaActualizado(ficheroOrigen, ficheroDestino), que comprueba si el fichero generado en build/img es más reciente que el original.
Si el fichero destino es más reciente que el original, no se convierte de nuevo. Pero si cambia el original, aún manteniendo el mismo nombre, cambiará también su marca
de tiempo, lo que hará que se convierta o comprima de nuevo. De la misma manera, si borramos un fichero destino, por ejemplo app.avif, al correr gulp lo creará de nuevo,
pero únicamente ese fichero, no los demás (app.webp y app.jpg)