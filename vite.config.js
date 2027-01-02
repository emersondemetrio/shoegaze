import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { changelog } from './tools/changelog.js';
import { robots } from './tools/llms.js';

export default defineConfig({ base: './', plugins: [svelte(), robots(), changelog()] });
