import { readFileSync, writeFileSync } from 'node:fs';
const parts = ['styles.css', 'ai.css', 'chat.css', 'markdown.css', 'voice.css', 'effects.css', 'glass.css', 'app.css', 'nav.css', 'data.css', 'story.css', 'product.css', 'social.css', 'states.css'];
writeFileSync(new URL('./dist/styles.css', import.meta.url), parts.map(part => readFileSync(new URL(`./src/${part}`, import.meta.url), 'utf8')).join('\n'));
