// Servimos el decodificador localmente, sin depender de un CDN.
import { cp, mkdir } from 'node:fs/promises';
await mkdir(new URL('../public/draco/', import.meta.url), { recursive: true });
await cp(new URL('../node_modules/three/examples/jsm/libs/draco/gltf/', import.meta.url), new URL('../public/draco/', import.meta.url), { recursive: true });
