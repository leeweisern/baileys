/**
 * Gives every relative import in the emitted declarations under types/ an explicit `.js` path, so consumers that
 * resolve with NodeNext (which requires extensions in ESM packages) read the same types as bundler resolution.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const root = resolve(import.meta.dir, '..', 'types')

const files = (dir: string): string[] =>
	readdirSync(dir).flatMap(name => {
		const path = join(dir, name)
		return statSync(path).isDirectory() ? files(path) : path.endsWith('.d.ts') ? [path] : []
	})

const specifier = /((?:from|import)\s*\(?\s*['"])(\.{1,2}(?:\/[^'"]*)?)(['"])/g

for (const file of files(root)) {
	const source = readFileSync(file, 'utf8')
	const fixed = source.replace(specifier, (match, before: string, path: string, after: string) => {
		if (/\.(js|json)$/.test(path)) return match
		const target = resolve(dirname(file), path)
		if (existsSync(`${target}.d.ts`)) return `${before}${path}.js${after}`
		if (existsSync(join(target, 'index.d.ts'))) return `${before}${path}/index.js${after}`
		return match
	})
	if (fixed !== source) writeFileSync(file, fixed)
}
