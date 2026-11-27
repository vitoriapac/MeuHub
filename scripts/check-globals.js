const fs = require('node:fs');
const path = require('node:path');
const { SourceTextModule } = require('node:vm');

const defaultIndex = path.join(__dirname, '..', 'index.html');
const site = new URL('https://meuhub.invalid/');

function* localScripts(indexPath) {
  const html = fs.readFileSync(indexPath, 'utf8');
  const scripts = /<!--[\s\S]*?(?:-->|$)|<script(?=[\s/>])(?<attributes>(?:[^>"']|"[^"]*"|'[^']*')*)>(?<source>[\s\S]*?)<\/script\s*>/gi;
  for (const { groups, index } of html.matchAll(scripts)) {
    if (groups.source === undefined) continue;

    const attributes = new Map();
    for (const [, name, doubleQuoted, singleQuoted, unquoted] of groups.attributes.matchAll(
      /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/g,
    )) {
      const key = name.toLowerCase();
      if (!attributes.has(key)) attributes.set(key, doubleQuoted ?? singleQuoted ?? unquoted ?? '');
    }
    const type = attributes.get('type')?.trim().toLowerCase();
    if (type && !/^(?:application|text)\/(?:java|ecma)script$/.test(type)) continue;

    if (!attributes.has('src')) {
      const line = html.slice(0, index).split('\n').length;
      yield { name: `${path.basename(indexPath)} (linha ${line})`, source: groups.source };
      continue;
    }
    const src = attributes.get('src').trim();
    if (!src) continue;
    const url = new URL(src, site);
    if (url.origin !== site.origin) continue;
    const name = decodeURIComponent(url.pathname.slice(1));
    yield { name, source: fs.readFileSync(path.join(path.dirname(indexPath), name), 'utf8') };
  }
}

function checkGlobals(indexPath) {
  if (!SourceTextModule) {
    throw new Error('Execute com: node --experimental-vm-modules scripts/check-globals.js');
  }

  let combinedSource = '';
  let count = 0;
  for (const { name, source } of localScripts(indexPath)) {
    combinedSource += source + '\n;\n';
    try {
      // O parser de módulos rejeita funções homônimas no escopo superior durante a compilação.
      new SourceTextModule(combinedSource);
    } catch (error) {
      throw new Error(`${name}: ${error.message}`);
    }
    count++;
  }

  if (!count) throw new Error(`Nenhum script clássico local encontrado em ${indexPath}`);
  console.log(`Nomes globais verificados em ${count} script${count === 1 ? '' : 's'} de ${path.basename(indexPath)}.`);
}

try {
  checkGlobals(path.resolve(process.argv[2] ?? defaultIndex));
} catch (error) {
  console.error(`Falha na verificação de nomes globais: ${error.message}`);
  process.exitCode = 1;
}
