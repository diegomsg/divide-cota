import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relative) {
  return fs.readFileSync(path.join(root, relative), 'utf8');
}

function exists(relative) {
  return fs.existsSync(path.join(root, relative));
}

test('index.html referencia apenas arquivos que existem', () => {
  const html = read('index.html');
  const references = [...html.matchAll(/(?:src|href)="(\.\/[^"#?]+)"/g)].map((match) => match[1]);
  assert.ok(references.length >= 4);
  for (const reference of references) {
    const relative = reference.replace(/^\.\//, '');
    assert.ok(exists(relative), `arquivo ausente: ${relative}`);
  }
});

test('manifest aponta para ícones existentes', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.lang, 'pt-BR');
  assert.equal(manifest.start_url, './');
  assert.ok(manifest.icons.length >= 3);
  for (const icon of manifest.icons) {
    const relative = icon.src.replace(/^\.\//, '');
    assert.ok(exists(relative), `ícone ausente: ${relative}`);
  }
});

test('nenhum módulo importa de CDN ou de http(s)', () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const relative = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) walk(relative);
      else if (entry.name.endsWith('.js')) files.push(relative);
    }
  };
  walk('src');

  for (const file of files) {
    const source = read(file);
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    for (const specifier of imports) {
      assert.ok(specifier.startsWith('.'), `${file} importa de fora: ${specifier}`);
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
      assert.ok(exists(resolved), `${file} importa arquivo inexistente: ${specifier}`);
    }
  }
});

test('service worker e CSS existem e o app declara o tema', () => {
  const sw = read('sw.js');
  assert.match(sw, /networkFirst/);
  assert.match(sw, /caches\.open/);

  const css = read('app.css');
  assert.match(css, /prefers-color-scheme: dark/);
  assert.match(css, /prefers-reduced-motion/);

  const html = read('index.html');
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /id="view"/);
});

test('o app não usa innerHTML com dados de usuário', () => {
  const files = ['src/ui/resumo.js', 'src/ui/detalhe.js', 'src/ui/memoria.js', 'src/ui/pessoas.js', 'src/ui/pagadores.js', 'src/ui/ajuda.js'];
  for (const file of files) {
    const source = read(file);
    assert.ok(!/innerHTML\s*=/.test(source), `${file} usa innerHTML`);
  }
});
