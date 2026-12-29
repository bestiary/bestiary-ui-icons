import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync, type INode } from 'svgson';
import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const rawIconsDir = path.join(rootDir, 'icons');

function parseRawChildren(svgContent: string) {
    const root = parseSync(svgContent);
    return root.children
        .filter((c): c is INode => c.type === 'element')
        .map((c) => [c.name, c.attributes] as [string, Record<string, string>]);
}

function rawIconsCatalogPlugin(): Plugin {
    const virtualId = 'virtual:icons-catalog';
    const resolvedVirtualId = '\0' + virtualId;

    return {
        name: 'bestiary-raw-icons-catalog',
        resolveId(id) {
            if (id === virtualId) return resolvedVirtualId;
        },
        configureServer(server) {
            server.watcher.add(rawIconsDir);
            const invalidate = (file: string) => {
                if (!file.startsWith(rawIconsDir)) return;
                const mod = server.moduleGraph.getModuleById(resolvedVirtualId);
                if (mod) {
                    server.moduleGraph.invalidateModule(mod);
                    server.ws.send({ type: 'full-reload' });
                }
            };
            server.watcher.on('add', invalidate);
            server.watcher.on('change', invalidate);
            server.watcher.on('unlink', invalidate);
        },
        load(id) {
            if (id !== resolvedVirtualId) return;
            if (!fs.existsSync(rawIconsDir)) {
                return 'export const catalog = [];';
            }

            const dirs = fs
                .readdirSync(rawIconsDir, { withFileTypes: true })
                .filter((d) => d.isDirectory())
                .map((d) => d.name)
                .sort();

            const metaByName = new Map<
                string,
                {
                    categories: string[];
                    tags: string[];
                    aliases: string[];
                    deprecated: boolean;
                }
            >();

            for (const name of dirs) {
                const metaPath = path.join(rawIconsDir, name, 'meta.json');
                let meta: {
                    categories?: string[];
                    tags?: string[];
                    aliases?: string[];
                    deprecated?: boolean;
                } = {};
                if (fs.existsSync(metaPath)) {
                    try {
                        meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
                    } catch {
                        meta = {};
                    }
                }
                metaByName.set(name, {
                    categories: meta.categories ?? [],
                    tags: meta.tags ?? [],
                    aliases: meta.aliases ?? [],
                    deprecated: Boolean(meta.deprecated),
                });
            }

            const resolveField = (
                name: string,
                field: 'categories' | 'tags',
                visited = new Set<string>(),
            ): string[] => {
                if (visited.has(name)) return [];
                visited.add(name);
                const entry = metaByName.get(name);
                if (!entry) return [];

                const result: string[] = [];
                const seen = new Set<string>();
                for (const value of entry[field]) {
                    if (value.startsWith('$extends:')) {
                        const parent = value.slice('$extends:'.length);
                        for (const inherited of resolveField(parent, field, visited)) {
                            if (!seen.has(inherited)) {
                                seen.add(inherited);
                                result.push(inherited);
                            }
                        }
                    } else if (!seen.has(value)) {
                        seen.add(value);
                        result.push(value);
                    }
                }
                return result;
            };

            const items = [];
            for (const name of dirs) {
                const iconDir = path.join(rawIconsDir, name);
                const outlinePath = path.join(iconDir, 'outline.svg');
                const solidPath = path.join(iconDir, 'solid.svg');
                const meta = metaByName.get(name)!;

                const rawOutlineSvg = fs.existsSync(outlinePath)
                    ? fs.readFileSync(outlinePath, 'utf8').trim()
                    : '';
                const rawSolidSvg = fs.existsSync(solidPath)
                    ? fs.readFileSync(solidPath, 'utf8').trim()
                    : '';

                let outline = null;
                let solid = null;
                try {
                    if (rawOutlineSvg) {
                        outline = {
                            name: `${name}-outline`,
                            variant: 'outline',
                            children: parseRawChildren(rawOutlineSvg),
                        };
                    }
                } catch {
                    outline = null;
                }
                try {
                    if (rawSolidSvg) {
                        solid = {
                            name: `${name}-solid`,
                            variant: 'solid',
                            children: parseRawChildren(rawSolidSvg),
                        };
                    }
                } catch {
                    solid = null;
                }

                items.push({
                    name,
                    categories: resolveField(name, 'categories'),
                    tags: resolveField(name, 'tags'),
                    aliases: meta.aliases,
                    deprecated: meta.deprecated,
                    outline,
                    solid,
                    rawOutlineSvg,
                    rawSolidSvg,
                });
            }

            return `export const catalog = ${JSON.stringify(items)};`;
        },
    };
}

export default defineConfig({
    plugins: [vue(), rawIconsCatalogPlugin()],
    resolve: {
        alias: [
            {
                find: '@bestiary-ui/icons-vue/Icon',
                replacement: path.resolve(rootDir, 'packages/icons-vue/src/Icon.ts'),
            },
            {
                find: '@bestiary-ui/icons-vue',
                replacement: path.resolve(rootDir, 'packages/icons-vue/src/index.ts'),
            },
            {
                find: '@bestiary-ui/icons',
                replacement: path.resolve(rootDir, 'packages/icons/src/index.ts'),
            },
        ],
    },
});
