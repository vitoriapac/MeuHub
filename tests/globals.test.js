const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const checkerPath = path.join(__dirname, '..', 'scripts', 'check-globals.js');

function checkIndex(t, html, scripts = {}, vmFlags = ['--experimental-vm-modules']) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'meuhub-globals-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const indexPath = path.join(directory, 'index.html');
  fs.writeFileSync(indexPath, html);
  for (const [name, source] of Object.entries(scripts)) {
    const scriptPath = path.join(directory, name);
    fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
    fs.writeFileSync(scriptPath, source);
  }
  return spawnSync(process.execPath, [...vmFlags, checkerPath, indexPath], { encoding: 'utf8' });
}

test('detecta funções globais duplicadas na ordem dos scripts do index', (t) => {
  const result = checkIndex(t, `
    <script defer src="js/z.js?v=1"></script>
    <script src='js/a.js?v=1#app' defer></script>
  `, {
    'js/a.js': 'function repetir() {}',
    'js/z.js': 'async function repetir() {}',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /js\/a\.js.*repetir/);
});

test('detecta funções globais duplicadas no mesmo script', (t) => {
  const result = checkIndex(t, '<script src=app.js></script>', {
    'app.js': 'function repetir() {}\nfunction repetir() {}',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /app\.js.*repetir/);
});

test('detecta colisão entre uma função e uma declaração lexical', (t) => {
  const result = checkIndex(t, `
    <script src="/js/funcoes.js"></script>
    <script src="/js/dados.js"></script>
  `, {
    'js/funcoes.js': 'function estado() {}',
    'js/dados.js': 'const estado = {};',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /js\/dados\.js.*estado/);
});

test('verifica declarações lexicais em scripts inline e externos', (t) => {
  const result = checkIndex(t, `
    <script type="text/javascript">let estado = 1;</script>
    <script src="dados.js"></script>
  `, { 'dados.js': 'let estado = 2;' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /dados\.js.*estado/);
});

test('ignora funções internas, strings, comentários e templates sem executar o JS', (t) => {
  const result = checkIndex(t, `
    <script src="app.js"></script>
    <script src="outro.js"></script>
  `, {
    'app.js': [
      'function repetir() {}',
      'function fora() { function interna() {} }',
      'const texto = "function repetir() {}";',
      '// function repetir() {}',
      'const modelo = `function repetir() {}`;',
      'process.exit(86);',
    ].join('\n'),
    'outro.js': 'function nova() { function interna() {} }\nthrow new Error("não executar");',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 scripts/);
});

test('ignora scripts remotos, módulos, dados e tags comentadas no HTML', (t) => {
  const result = checkIndex(t, `
    <!-- <script src="comentado.js"></script> -->
    <script src="https://cdn.invalid/remoto.js"></script>
    <script src="//cdn.invalid/remoto.js"></script>
    <script type="module" src="modulo.js"></script>
    <script type="application/json">{ "chave": 1 }</script>
    <script data-exemplo='src="outro.js"' src="app.js"></script>
  `, { 'app.js': 'function principal() {}' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 script/);
});

test('indica se um script local do index está ausente', (t) => {
  const result = checkIndex(t, '<script src="ausente.js"></script>');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ausente\.js/);
});

test('orienta execução quando o suporte experimental está desabilitado', (t) => {
  const result = checkIndex(t, '<script>function principal() {}</script>', {}, ['--no-experimental-vm-modules']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--experimental-vm-modules/);
});
