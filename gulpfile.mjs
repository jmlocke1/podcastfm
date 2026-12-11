import gulp from 'gulp';
const { src, dest, watch, parallel } = gulp;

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
	await cache.clearAll();
	done();
}



function css() {
	return src('src/scss/app.scss')
		.pipe(plumber())
		.pipe(sourcemaps.init())
		.pipe(sass({ outputStyle: 'expanded' })) // Para minificar el css, cambiar a compressed
		// .pipe(postcss([autoprefixer(), cssnano() ])) // Descomentar cuando se quiera minificar el proyecto
		.pipe(postcss([ autoprefixer() ]))
		.pipe(sourcemaps.write('.'))
		.pipe(dest('build/css'));
}

// function imagenes() {
// 	return src('src/img/**/*.{png,jpg,jpeg,svg}')
// 		.pipe(plumber())
// 		.pipe(cache(imagemin({ optimizationLevel: 3 })))
// 		.pipe(dest('build/img'));
// }

// function versionWebp() {
// 	return src('src/img/**/*.{png,jpg,jpeg}')
// 		.pipe(plumber())
// 		.pipe(webp())
// 		.pipe(dest('build/img'));
// }

// function versionAvif() {
// 	const opciones = {
// 		quality: 50
// 	};
// 	return src('src/img/**/*.{png,jpg,jpeg}')
// 		.pipe(plumber())
// 		.pipe(avif(opciones))
// 		.pipe(dest('build/img'));
// }



async function convertirAvif() {
	const origen = 'src/img';
	const destino = 'build/img';
	const extensiones = new Set(['.png', '.jpg', '.jpeg']);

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
			const salidaAvif = path.join(
				destino,
				relativa.replace(/\.(png|jpg|jpeg)$/i, '.avif')
			);

			await fs.mkdir(path.dirname(salidaAvif), { recursive: true });

			try {
				await sharp(rutaCompleta)
					.avif({ quality: 50 })
					.toFile(salidaAvif);
			} catch (err) {
				console.error(`Error al convertir a AVIF "${relativa}":`, err.message);
			}
		}
	}

	await recorrer(origen);
}


async function convertirWebp() {
	const origen = 'src/img';
	const destino = 'build/img';
	const extensiones = new Set(['.png', '.jpg', '.jpeg']);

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
			const salidaWebp = path.join(
				destino,
				relativa.replace(/\.(png|jpg|jpeg)$/i, '.webp')
			);

			await fs.mkdir(path.dirname(salidaWebp), { recursive: true });

			try {
				await sharp(rutaCompleta)
					.webp({ quality: 75 })
					.toFile(salidaWebp);
			} catch (err) {
				console.error(`Error al convertir a WebP "${relativa}":`, err.message);
			}
		}
	}

	await recorrer(origen);
}

/**
 * Optimiza las imágenes jpg y png
 */
async function optimizarRaster() {
	const origen = 'src/img';
	const destino = 'build/img';

	async function recorrer(dirActual) {
		const entradas = await fs.readdir(dirActual, { withFileTypes: true });

		for (const entrada of entradas) {
			const rutaCompleta = path.join(dirActual, entrada.name);

			if (entrada.isDirectory()) {
				await recorrer(rutaCompleta);
				continue;
			}

			const ext = path.extname(entrada.name).toLowerCase();
			if (ext !== '.jpg' && ext !== '.jpeg' && ext !== '.png' && ext !== '.svg') continue;

			const relativa = path.relative(origen, rutaCompleta);
			const rutaSalida = path.join(destino, relativa);

			await fs.mkdir(path.dirname(rutaSalida), { recursive: true });

			try {
				if (ext === '.svg') {
					await fs.copyFile(rutaCompleta, rutaSalida);
				} else if (ext === '.jpg' || ext === '.jpeg') {
					await sharp(rutaCompleta)
						.jpeg({ quality: 80, mozjpeg: true })
						.toFile(rutaSalida);
				} else if (ext === '.png') {
					await sharp(rutaCompleta)
						.png({ compressionLevel: 9 })
						.toFile(rutaSalida);
				}
			} catch (err) {
				console.error(`Error al procesar "${relativa}":`, err.message);
			}
		}
	}

	await recorrer(origen);
}

function dev(done) {
	watch('src/scss/**/*.scss', css);
	watch('src/img/**/*', allImages);
	done();
}

const allImages = parallel(optimizarRaster, convertirWebp, convertirAvif);

export {
	css,
	dev,
	optimizarRaster,
	convertirAvif,
	convertirWebp,
	allImages
};

export default parallel(allImages, css, dev);