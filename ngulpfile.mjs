import gulp from 'gulp';
const { src, dest, watch, parallel, series } = gulp;

// SHARP. Esta librería comprime y convierte todas las imágenes
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// CSS y SASS
import * as dartSass from 'sass';
import gulpSass from 'gulp-sass';
const sass = gulpSass(dartSass);
import plumber from 'gulp-plumber';
import postcss from 'gulp-postcss';
import autoprefixer from 'autoprefixer';
import sourcemaps from 'gulp-sourcemaps';
import cssnano from 'cssnano';

export async function clearCache(done) {
	// Si usas gulp-cache, impórtalo arriba antes de llamar a cache.clearAll()
	done();
}

// .pipe(postcss([autoprefixer(), cssnano() ])) // Descomentar cuando se quiera minificar el proyecto
function css() {
	return src('src/scss/app.scss')
		.pipe(plumber({
			errorHandler(err) {
				console.error('\n[SASS ERROR]', err.message);
				this.emit('end');
			}
		}))
		.pipe(sourcemaps.init())
		.pipe(sass({ outputStyle: 'expanded' }))
		.pipe(postcss([autoprefixer()]))
		.pipe(sourcemaps.write('.'))
		.pipe(dest('build/css'));
}

async function estaActualizado(origenArchivo, destinoArchivo) {
	try {
		const [statOrigen, statDestino] = await Promise.all([
			fs.stat(origenArchivo),
			fs.stat(destinoArchivo),
		]);
		return statOrigen.mtimeMs <= statDestino.mtimeMs;
	} catch {
		return false;
	}
}

/**
 * Optimiza las imágenes jpg y png. Convierte las imágenes al formato Avif y Webp
 */
async function optimizarRaster() {
	const origen = 'src/img';
	const destino = 'build/img';
	const extensiones = new Set(['.png', '.jpg', '.jpeg', '.svg']);

	async function recorrer(dirActual) {
		const entradas = await fs.readdir(dirActual, { withFileTypes: true });

		for (const entrada of entradas) {
			const rutaCompleta = path.join(dirActual, entrada.name);

			if (entrada.isDirectory()) {
				await recorrer(rutaCompleta);
				continue;
			}

			const ext = path.extname(entrada.name).toLowerCase();
			if (!extensiones.has(ext)) continue;

			const relativa = path.relative(origen, rutaCompleta);
			const rutaSalida = path.join(destino, relativa);

			await fs.mkdir(path.dirname(rutaSalida), { recursive: true });

			if (ext === '.svg') {
				try {
					if (!(await estaActualizado(rutaCompleta, rutaSalida))) {
						await fs.copyFile(rutaCompleta, rutaSalida);
					}
				} catch (err) {
					console.error(`Error al copiar SVG "${relativa}":`, err.message);
				}
				continue;
			}

			const baseSinExt = relativa.replace(/\.(png|jpg|jpeg)$/i, '');
			const salidaAvif = path.join(destino, `${baseSinExt}.avif`);
			const salidaWebp = path.join(destino, `${baseSinExt}.webp`);

			const [alDiaOriginal, alDiaAvif, alDiaWebp] = await Promise.all([
				estaActualizado(rutaCompleta, rutaSalida),
				estaActualizado(rutaCompleta, salidaAvif),
				estaActualizado(rutaCompleta, salidaWebp),
			]);

			// Si ya existen los tres archivos y son igual de recientes o más nuevos, se salta
			if (alDiaOriginal && alDiaAvif && alDiaWebp) {
				continue;
			}

			try {
				if (!alDiaOriginal) {
					if (ext === '.jpg' || ext === '.jpeg') {
						await sharp(rutaCompleta)
							.jpeg({ quality: 80, mozjpeg: true })
							.toFile(rutaSalida);
					} else if (ext === '.png') {
						await sharp(rutaCompleta)
							.png({ compressionLevel: 9 })
							.toFile(rutaSalida);
					}
				}
			} catch (err) {
				console.error(`Error al procesar "${relativa}":`, err.message);
			}

			// Convertir a Avif
			try {
				if (!alDiaAvif) {
					await sharp(rutaCompleta)
						.avif({ quality: 50 })
						.toFile(salidaAvif);
				}
			} catch (err) {
				console.error(`Error al convertir a AVIF "${relativa}":`, err.message);
			}

			// Convertir a Webp
			try {
				if (!alDiaWebp) {
					await sharp(rutaCompleta)
						.webp({ quality: 75 })
						.toFile(salidaWebp);
				}
			} catch (err) {
				console.error(`Error al convertir a WebP "${relativa}":`, err.message);
			}
		}
	}

	await recorrer(origen);
}

function dev() {
	watch('src/scss/**/*.scss', css);
	watch('src/img/**/*', optimizarRaster);
}

export {
	css,
	dev,
	optimizarRaster
};

export default series(parallel(optimizarRaster, css), dev);