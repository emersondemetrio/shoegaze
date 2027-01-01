import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { robots } from './tools/llms.js';

export default defineConfig({ base: './', plugins: [svelte(), robots()] });
