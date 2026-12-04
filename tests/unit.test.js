// Testes unitários rápidos (Node 24+, sem dependências) para lógica pura de core.js, sync.js e financas.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function createAppSandbox() {
  const store = new Map();
  const noop = () => {};
  const makeEl = () => ({
    style: { setProperty: noop, removeProperty: noop },
    dataset: {},
    classList: { toggle: noop, add: noop, remove: noop, contains: () => false },
    setAttribute: noop,
    removeAttribute: noop,
    append: noop,
    prepend: noop,
    remove: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop,
    innerHTML: '',
    textContent: ''
  });

  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };

  const ctx = {
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    Number,
    String,
    Boolean,
    Promise,
    Error,
    parseInt,
    parseFloat,
    isFinite,
    isNaN,
    CompressionStream,
    DecompressionStream,
    TextEncoder,
    Response,
    btoa,
    atob,
    setTimeout: noop,
    clearTimeout: noop,
    setInterval: noop,
    clearInterval: noop,
    localStorage,
    navigator: { language: 'pt-BR' },
    location: { search: '', pathname: '/' },
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    document: {
      documentElement: makeEl(),
      head: makeEl(),
      body: makeEl(),
      activeElement: makeEl(),
      hidden: false,
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
      createElement: makeEl,
      addEventListener: noop
    },
    addEventListener: noop,
    auditClean: (h) => (Array.isArray(h) ? h : []),
    snaps: () => { try { return JSON.parse(localStorage.getItem('hub-snaps') || '[]'); } catch (e) { return []; } },
    SNK: 'hub-snaps',
    AUDIT_KEY: 'hub-history',
    PROFILE_KEY: 'hub-view-profiles',
    PRIV: false,
    normTags: (s) => String(s || '').split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean).join(', '),
    tagsU: () => [],
    applyTheme: noop,
    applyA11y: noop,
    render: noop,
    track: noop,
    toast: noop,
    undoReset: noop,
    nowH: () => '12:00'
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.createContext(ctx);
  for (const file of ['js/core.js', 'js/projetos.js', 'js/habitos.js', 'js/diario.js', 'js/sync.js', 'js/financas.js', 'js/financas-fechamento.js', 'js/financas-analises.js', 'js/financas-anual.js', 'js/financas-contas.js', 'js/financas-fluxo.js', 'js/financas-parcelas.js', 'js/financas-recorrencias.js', 'js/financas-simulacao.js', 'js/financas-import.js', 'js/financas-invest.js']) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  return vm.runInContext(
    '({ S, SY, save, saveSY, localStorage, esc, ds, fmt, withTimeout, taskPaused, taskWaiting, taskReady, taskDependencyStatus, taskDependencyReviewVersion, readTaskDependencies: (...args) => readTaskDependencies(...args), waitingTasks, goalTracks, storageSummary, saveUI, gzipStr, ungzipStr, gzipBin, ungzipVal, idbKey, diaArchiveYear, SK, DOMS, chunks, merge3, conflictTarget, conflictStore, norm, num, simulatedCardCycle, simulatePurchase, parseFinNL, parseNL, parseCSV, parseOFX, statementRowStatus, budgetDailyReference, wealthComposition, trackedWealth, installmentPreviewRows, installmentInvoiceGroups, finInit, applyRules, finArchiveYear, reserveRecordedContributions, FC, dictCat, dictSub, histCat, invInit, invHandleChange, invUsd, invUnitBrl, invValBrl, invParseSheetId, invExtractSheetPrices, monthlyReviewData: (...args) => monthlyReviewData(...args), habitCalendar: (...args) => habitCalendar(...args), habitSetRule: (...args) => habitSetRule(...args), habitPlanPause: (...args) => habitPlanPause(...args), habitStopPause: (...args) => habitStopPause(...args), habitWeekProgress: (...args) => habitWeekProgress(...args), habitDayStreak: (...args) => habitDayStreak(...args), habitWeekStreak: (...args) => habitWeekStreak(...args), habitChangesValid: (...args) => habitChangesValid(...args) })',
    ctx
  );
}

const app = createAppSandbox();

test('sincronização mantém data e saldo conferidos da mesma versão', () => {
 const base={date:'2026-01-01',balance:100},local={date:'2026-01-01',balance:200},remote={date:'2026-03-01',balance:100},conflicts=[];
 const result=app.merge3(base,local,remote,conflicts,['fin','acc',{id:'a'},'statementCheckpoint']);
 assert.equal(result.date,'2026-01-01');assert.equal(result.balance,200);assert.equal(conflicts.length,1);
});
test('sincronização mantém um acerto compartilhado coerente em conflito', () => {
 const local={id:'shared-settle-s',sharedSplit:'s',k:'in',ac:'a',v:30},remote={id:'shared-settle-s',sharedSplit:'s',k:'out',ac:'b',v:40},conflicts=[];
 const result=app.merge3(undefined,local,remote,conflicts,['fin','tx',{id:'shared-settle-s'}]);
 assert.equal(result.k,'in');assert.equal(result.ac,'a');assert.equal(result.v,30);assert.equal(conflicts.length,1);
});

test('finanças: filtro da importação distingue decisões, duplicatas e linhas prontas', () => {
  assert.equal(app.statementRowStatus({dup:true, matches:[], index:1}, {}), 'duplicate');
  assert.equal(app.statementRowStatus({hold:true, matches:[], index:2}, {}), 'decision');
  assert.equal(app.statementRowStatus({hold:true, matches:[], index:2}, {review:{2:'new'}}), 'ready');
  assert.equal(app.statementRowStatus({dup:false, matches:[], index:3}, {}), 'ready');
});

test('finanças: referência diária desconta o agendado e não inventa margem negativa', () => {
  assert.equal(app.budgetDailyReference(1000, 400, 200, 10), 40);
  assert.equal(app.budgetDailyReference(1000, 900, 200, 10), 0);
  assert.equal(app.budgetDailyReference(1000, 400, 0, 0), null);
});

test('finanças: composição de patrimônio soma contas e cartões sem duplicar ativos vinculados', () => {
  const a=createAppSandbox();
  const F=a.finInit();
  F.acc=[{id:'a',ty:'cc',ini:100},{id:'c',ty:'card',ini:0}];
  F.tx=[{id:'1',k:'out',v:20,ac:'c',d:'2020-01-01'}];
  const parts=a.wealthComposition(F);
  assert.equal(parts.accounts,100);
  assert.equal(parts.cards,-20);
  assert.equal(parts.accounts+parts.cards+parts.positions+parts.assets,a.trackedWealth(F));
});

test('finanças: prévia de parcelamento distingue data da compra e vencimento da fatura', () => {
  const rows=app.installmentPreviewRows({v:'200',pc:'2',d:'2030-01-31'}, {ty:'card',close:28,due:10});
  assert.equal(rows[0].d,'2030-01-31');
  assert.equal(rows[0].payment,'2030-03-10');
  assert.equal(rows[1].payment,'2030-03-10');
});

test('finanças: simulação soma compromissos adicionais uma vez nos dois cenários', () => {
  const F={acc:[{id:'a',ty:'cc',ini:1000}],tx:[{id:'x',k:'out',ac:'a',d:'2030-01-10',v:100}]};
  const result=app.simulatePurchase(F,'a','2030-01-20',20000,1,0,'2030-01-01','',undefined,[{d:'2030-01-15',v:-50}]);
  assert.equal(result.base,85000);assert.equal(result.scenario,65000);
});

test('finanças: parcelas na mesma fatura são agrupadas antes da comparação', () => {
  const rows=app.installmentPreviewRows({v:'200',pc:'2',d:'2030-01-31'}, {ty:'card',close:28,due:10});
  const groups=app.installmentInvoiceGroups(rows);
  assert.equal(groups.length,1);assert.equal(groups[0].value,200);assert.equal(groups[0].closing,'2030-02-28');
});

test('finanças: mesclagem não combina a direção de uma operação com a conta de outra versão', () => {
  const original = { id: 'move', k: 'out', v: 100, ac: 'main', investOp: 'aporte', investGoal: 'reserve' };
  const local = { ...original, k: 'in', investOp: 'resgate' };
  const remote = { ...original, k: 'tr', to: 'vault', investAccount: 'vault' };
  const wrap = tx => ({ fin: { tx: [tx] } });
  const conflicts = [];
  assert.equal(app.merge3(wrap(original), wrap(local), wrap(remote), conflicts).fin.tx[0], local);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].remote, remote);
  assert.equal(app.merge3(wrap(original), wrap(local), wrap({ ...original, checked: true }), []).fin.tx[0].checked, true);
});


test('finanças: meta mensal considera só aportes registrados no período até a data de corte', () => {
  const tx = [
    {k:'out',cat:'Reserva',investOp:'aporte',d:'2026-11-02',v:100},
    {k:'out',cat:'Reserva',investOp:'aporte',d:'2026-11-20',v:50},
    {k:'out',cat:'Reserva',investOp:'aporte',d:'2026-10-02',v:300},
    {k:'out',cat:'Outros',d:'2026-11-02',v:400},
    {k:'in',cat:'Reserva',d:'2026-11-02',v:200},
    {k:'out',cat:'Reserva',investOp:'aporte',v:1000}
  ];
  assert.equal(app.reserveRecordedContributions(tx,'2026-11','2026-11-10'),100);
  assert.equal(app.reserveRecordedContributions(tx,'2026-11','2026-11-30'),150);
});

test('finanças: meta mensal da reserva aceita valor, rejeita inválido e pode ser removida', () => {
  const { S, finInit, invHandleChange } = createAppSandbox();
  const F = finInit(), goal = { id: 'reserve-test', res: 1, saved: 0, target: 1000 };
  F.goals.push(goal);
  const change = value => invHandleChange({ dataset: { reserveMonthly: goal.id }, value });
  assert.equal(change('250,50'), 1);
  assert.equal(goal.monthlyTarget, 250.5);
  change('-1');
  assert.equal(goal.monthlyTarget, 250.5);
  change('');
  assert.equal(goal.monthlyTarget, undefined);
});

test('hábitos preservam a regra anterior e pulam os dias fora da frequência e da pausa', () => {
  const { habitCalendar, habitSetRule, habitPlanPause, habitStopPause, habitDayStreak } = app;
  const h = { log: { '2026-10-28': 1, '2026-10-29': 1, '2026-10-30': 1, '2026-10-31': 1, '2026-11-04': 1 } };
  habitSetRule(h, { mode: 'specific', days: [1, 3, 5] }, '2026-10-30');
  const pause = habitPlanPause(h, '2026-11-02', '2026-11-06', '2026-11-01');
  habitStopPause(h, pause.id, '2026-11-04');
  const calendar = habitCalendar(h);
  assert.equal(calendar.status('2026-10-29'), 'daily');
  assert.equal(calendar.status('2026-10-30'), 'daily');
  assert.equal(calendar.status('2026-10-31'), 'off');
  assert.equal(calendar.status('2026-11-01'), 'off');
  assert.equal(calendar.status('2026-11-02'), 'paused');
  assert.equal(calendar.status('2026-11-03'), 'paused');
  assert.equal(calendar.status('2026-11-04'), 'daily');
  assert.equal(h.log['2026-10-31'], 1);
  assert.equal(habitDayStreak(h, '2026-11-06', calendar, '2026-11-06'), 4, 'o dia previsto em aberto ainda não quebra a sequência');
  assert.equal(habitDayStreak(h, '2026-11-07'), 0, 'a falta de sexta quebra a sequência no sábado');
});

test('hábitos semanais atravessam a virada do mês e uma semana toda pausada', () => {
  const { habitCalendar, habitSetRule, habitPlanPause, habitWeekProgress, habitWeekStreak } = app;
  const h = { perWeek: 4, log: { '2026-10-26': 1, '2026-10-27': 1, '2026-10-31': 1, '2026-11-05': 1, '2026-11-09': 1 } };
  habitSetRule(h, { mode: 'weekly', target: 2 }, '2026-10-28');
  habitPlanPause(h, '2026-10-30', '2026-10-31', '2026-10-28');
  habitPlanPause(h, '2026-11-02', '2026-11-08', '2026-10-28');
  const calendar = habitCalendar(h);
  const partial = habitWeekProgress(h, '2026-11-01', calendar);
  assert.equal(partial.required, 2, 'arredonda (4 × 2 dias + 2 × 3 dias) ÷ 7 para cima');
  assert.equal(partial.done, 2, 'marcação no sábado pausado não cumpre a meta');
  assert.equal(habitWeekProgress(h, '2026-11-08', calendar).required, 0);
  assert.equal(habitWeekProgress(h, '2026-11-09', calendar).required, 2);
  assert.equal(habitWeekStreak(h, '2026-11-09', calendar, habitWeekProgress(h, '2026-11-09', calendar), '2026-11-09'), 1);
  assert.equal(h.log['2026-11-05'], 1);
});

test('hábitos encerram sequências por falta histórica e mantêm a tolerância no período atual', () => {
  const { habitCalendar, habitDayStreak, habitWeekProgress, habitWeekStreak } = app;
  const daily = { log: { '2026-11-20': 1 } };
  const dayCalendar = habitCalendar(daily);
  assert.equal(habitDayStreak(daily, '2026-11-21', dayCalendar, '2026-11-21'), 1);
  assert.equal(habitDayStreak(daily, '2026-11-21', dayCalendar, '2026-11-22'), 0);
  const weekly = { perWeek: 1, log: { '2026-11-15': 1 } };
  const weekCalendar = habitCalendar(weekly), sunday = habitWeekProgress(weekly, '2026-11-22', weekCalendar);
  assert.equal(habitWeekStreak(weekly, '2026-11-22', weekCalendar, sunday, '2026-11-22'), 1);
  assert.equal(habitWeekStreak(weekly, '2026-11-22', weekCalendar, sunday, '2026-11-23'), 0);
});

test('hábitos semanais preservam a sequência anterior em recorte histórico parcial', () => {
  const { habitCalendar, habitWeekProgress, habitWeekStreak } = app;
  const h = { perWeek: 1, log: { '2026-11-15': 1, '2026-11-20': 1 } };
  const calendar = habitCalendar(h), thursday = '2026-11-19', sunday = '2026-11-22';
  const partial = habitWeekProgress(h, thursday, calendar);
  assert.equal(partial.done, 0, 'a marcação de sexta fica fora do recorte até quinta');
  assert.equal(habitWeekStreak(h, thursday, calendar, partial, '2026-11-26'), 1);
  assert.equal(habitWeekStreak(h, sunday, calendar, habitWeekProgress(h, sunday, calendar), '2026-11-26'), 2);
});

test('hábitos atravessam pausas longas sem perder o último período cumprido', () => {
  const { habitCalendar, habitSetRule, habitPlanPause, habitDayStreak, habitWeekProgress, habitWeekStreak } = app;
  const daily = { log: { '2025-01-01': 1 } };
  habitPlanPause(daily, '2025-01-02', '2026-11-27', '2025-01-02');
  assert.equal(habitDayStreak(daily, '2026-11-28', habitCalendar(daily), '2026-11-28'), 1);

  const weekly = { perWeek: 1, log: { '2016-12-31': 1 } };
  habitPlanPause(weekly, '2017-01-02', '2026-11-22', '2017-01-02');
  const streak = h => {
    const calendar = habitCalendar(h), day = '2026-11-23';
    return habitWeekStreak(h, day, calendar, habitWeekProgress(h, day, calendar), day);
  };
  assert.equal(streak(weekly), 1);

  habitSetRule(weekly, { mode: 'daily' }, '2021-01-04');
  habitSetRule(weekly, { mode: 'weekly', target: 1 }, '2022-01-03');
  assert.equal(streak(weekly), 0, 'uma semana sem regra semanal interrompe a sequência mesmo durante a pausa');
});

test('mesclagem de hábitos converge nas duas ordens e guarda versões, pausas e logs', () => {
  const { habitCalendar, habitSetRule, habitPlanPause, habitStopPause, habitChangesValid, merge3 } = app;
  const day = '2026-11-04';
  const base = { habits: [{ id: 'h', log: { '2026-11-01': 1 } }] };
  const p = habitPlanPause(base.habits[0], '2026-11-02', '2026-11-09', '2026-11-01');
  const left = structuredClone(base), right = structuredClone(base);
  const [l] = left.habits, [r] = right.habits;
  habitSetRule(l, { mode: 'specific', days: [1, 3, 5] }, day);
  habitSetRule(r, { mode: 'weekly', target: 3 }, day);
  habitStopPause(l, p.id, day);
  habitStopPause(r, p.id, '2026-11-05');
  const future = habitPlanPause(r, '2026-11-16', '2026-11-17', day);
  habitStopPause(r, future.id, '2026-11-06');
  l.log[day] = 1;
  r.log['2026-11-03'] = 1;
  const [merged] = merge3(base, left, right, []).habits;
  const [reversed] = merge3(base, right, left, []).habits;
  const [backup] = merge3({}, right, left, []).habits;
  const rules = merged.habitChanges.filter(x => x.kind === 'rule').sort((a, b) => a.id < b.id ? -1 : 1);
  assert.equal(rules.length, 2);
  assert.equal(habitCalendar(merged).rule(day).id, rules.at(-1).id);
  assert.equal(habitCalendar(reversed).rule(day).id, rules.at(-1).id);
  assert.equal(habitCalendar(backup).rule(day).id, rules.at(-1).id);
  assert.equal(habitCalendar(merged).status('2026-11-03'), 'paused');
  assert.notEqual(habitCalendar(merged).status(day), 'paused');
  assert.notEqual(habitCalendar(merged).status('2026-11-16'), 'paused');
  assert.deepEqual(JSON.parse(JSON.stringify(merged.log)), { '2026-11-01': 1, '2026-11-03': 1, [day]: 1 });
  assert.ok(habitChangesValid(merged.habitChanges));
  assert.equal(habitChangesValid([...merged.habitChanges, { ...p, id: 'invalid', end: '2026-02-29' }]), false);
  assert.equal(habitChangesValid([...merged.habitChanges, { ...rules[0], id: 'invalid', mode: 'specific', days: [1, 1] }]), false);
});

test('core: esc, ds, fmt e normTags básicos', () => {
  assert.equal(app.esc('<script>"a"&\'b\'</script>'), '&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;');
  assert.equal(app.ds(new Date(2026, 10, 5)), '2026-11-05');
  assert.equal(app.fmt('2026-11-05'), '05 nov');
});

test('retrospectiva mensal considera conclusões datadas e hábitos realizados até o dia local', () => {
  const { S, monthlyReviewData } = createAppSandbox();
  S.tasks = [
    { done: true, dd: '2024-01-31' }, { done: true, dd: '2024-02-01', archived: true },
    { done: true, dd: '2024-02-29' }, { done: true, dd: '2024-02-30' }, { done: true },
    { done: false, dd: '2024-02-01' }
  ];
  S.reads = [{ st: 'f', df: '2024-02-15' }, { st: 'f' }, { st: 'a', df: '2024-02-02' }];
  S.projects = [
    { status: 'done', completedOn: '2024-02-01', end: '2024-01-01', archived: true },
    { status: 'done', end: '2024-02-04' }, { status: 'active', completedOn: '2024-02-05' }
  ];
  S.habits = [{ perWeek: 6, log: { '2024-02-01': true, '2024-02-02': false, '2024-02-03': 1, '2024-02-29': true, '2024-03-01': true } }];
  const partial = monthlyReviewData('2024-02', '2024-02-03');
  assert.deepEqual(JSON.parse(JSON.stringify(partial.counts)), { tasks: 1, habits: 2, reads: 0, projects: 1 });
  assert.deepEqual(JSON.parse(JSON.stringify(partial.undated)), { tasks: 2, reads: 1, projects: 1 });
  assert.equal(partial.end, '2024-02-03');
  const leap = monthlyReviewData('2024-02', '2024-03-01');
  assert.equal(leap.end, '2024-02-29');
  assert.equal(leap.counts.tasks, 2);
  assert.equal(leap.counts.habits, 3);
  assert.equal(leap.counts.reads, 1);
  assert.equal(monthlyReviewData('2025-02', '2025-03-01').end, '2025-02-28');
  assert.equal(monthlyReviewData('2024-12', '2025-01-01').end, '2024-12-31');
  assert.equal(monthlyReviewData('2025-01', '2025-01-01').end, '2025-01-01');
  assert.equal(monthlyReviewData('2025-02', '2025-01-01'), null);
  assert.equal(monthlyReviewData('2024-13', '2025-01-01'), null);
});

test('sync: chunks não divide par surrogate de emoji ao meio', () => {
  const emoji = '😀'; // 2 code units UTF-16
  const input = 'abc' + emoji + 'def';
  const parts = app.chunks(input, 4); // índice 4 cairia no meio de 😀
  assert.equal(parts.join(''), input);
  for (const p of parts) {
    assert.ok(!/[\uD800-\uDBFF]$/.test(p), 'chunk não deve terminar em high surrogate');
    assert.ok(!/^[\uDC00-\uDFFF]/.test(p), 'chunk não deve começar em low surrogate');
  }
});

test('sync: merge3 mescla alterações independentes e detecta conflito no mesmo campo', () => {
  const base = {
    tasks: [
      { id: 't1', t: 'Original', done: false },
      { id: 't2', t: 'Apagar no remoto', done: false }
    ],
    goal: 3
  };
  const local = {
    tasks: [
      { id: 't1', t: 'Original', done: true },
      { id: 't2', t: 'Apagar no remoto', done: false },
      { id: 't3', t: 'Criada local', done: false }
    ],
    goal: 3
  };
  const remote = {
    tasks: [
      { id: 't1', t: 'Original', done: false },
      { id: 't4', t: 'Criada remoto', done: false }
    ],
    goal: 5
  };

  const conflicts = [];
  const merged = app.merge3(base, local, remote, conflicts);
  assert.equal(conflicts.length, 0);
  assert.equal(merged.goal, 5);
  assert.deepEqual(
    [...merged.tasks.map((t) => t.id)].sort(),
    ['t1', 't3', 't4']
  );
  assert.equal(merged.tasks.find((t) => t.id === 't1').done, true);

  const c2 = [];
  const conflictMerge = app.merge3({ a: 1 }, { a: 2 }, { a: 3 }, c2);
  assert.equal(c2.length, 1);
  assert.equal(conflictMerge.a, 2); // mantém local em conflito
});

test('financas: norm e num tratam acentos e separadores brasileiros', () => {
  assert.equal(app.norm('Alimentação & Café'), 'alimentacao & cafe');
  assert.equal(app.num('R$ 1.234,56'), 1234.56);
  assert.equal(app.num('1.000'), 1000);
  assert.equal(app.num('49.90'), 49.9);
});

test('financas: simulatedCardCycle respeita fechamento e virada de mês', () => {
  const card = { id: 'c1', ty: 'card', close: 20, due: 5 };
  const beforeClose = app.simulatedCardCycle('2026-11-15', card);
  assert.equal(beforeClose.closing, '2026-11-20');
  assert.equal(beforeClose.payment, '2026-12-05');

  const afterClose = app.simulatedCardCycle('2026-11-25', card);
  assert.equal(afterClose.closing, '2026-12-20');
  assert.equal(afterClose.payment, '2027-01-05');
});

test('financas: simulatePurchase calcula parcelas, juros e saldo mínimo sem mutar estado', () => {
  const fin = {
    acc: [{ id: 'cc1', ty: 'cc', n: 'Conta', ini: 1000 }],
    tx: [{ id: 'x1', k: 'out', ac: 'cc1', v: 200, d: '2026-11-25' }]
  };
  const res = app.simulatePurchase(fin, 'cc1', '2026-11-22', 30000, 3, 0, '2026-11-22', '');
  assert.equal(res.total, 30000); // em centavos
  assert.equal(res.schedule.length, 3);
  assert.equal(res.base, 80000); // 1000 - 200 = 800,00
  assert.equal(res.scenario, 50000); // 800 - 300 = 500,00
  assert.equal(fin.tx.length, 1); // não muta fin.tx
});

test('financas: parseFinNL extrai descrição, valor e hashtags', () => {
  const parsed = app.parseFinNL('Almoço no mercado R$ 45,90 #alimentacao', '', false);
  assert.equal(parsed.t, 'Almoço no mercado');
  assert.equal(parsed.v, '45,90');
  assert.equal(parsed.tg, 'alimentacao');
});

test('financas: parseCSV e parseOFX processam extratos com segurança', () => {
  const rows = app.parseCSV('Data;Descrição;Valor\n20/11/2026;"Mercado; Central";-125,50\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[1][1], 'Mercado; Central');

  const ofx = `<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
    <STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261120120000<TRNAMT>-89.90<FITID>123<NAME>Padaria &amp; Café</STMTTRN>
  </BANKTRANLIST><LEDGERBAL><BALAMT>1500.00</BALAMT></LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
  const parsed = app.parseOFX(ofx);
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.items[0].dt, '2026-11-20');
  assert.equal(parsed.items[0].amt, -89.9);
  assert.equal(parsed.items[0].desc, 'Padaria & Café');
  assert.equal(parsed.balAmt, 1500);
});

test('financas-invest: conversão USD/BRL, parse de sheetId e extração de cotações CSV', () => {
  const inv = app.invInit({ acc: [], tx: [] });
  inv.cfg.usd = 5.5;
  assert.equal(app.invUsd(inv), 5.5);
  assert.equal(app.invUnitBrl({ price: 10, cur: 'USD' }, 5.5), 55);
  assert.equal(app.invValBrl({ qty: 2, price: 10, cur: 'USD' }, 5.5), 110);

  const sid = app.invParseSheetId('https://docs.google.com/spreadsheets/d/1a3EeYg_p0w2aD_EJXr4s5KAxcrI1yfriUgPbOb2qovM/edit');
  assert.equal(sid, '1a3EeYg_p0w2aD_EJXr4s5KAxcrI1yfriUgPbOb2qovM');

  const res = app.invExtractSheetPrices('Ativo,Cotação\nPETR4,"R$ 38,50"\nIVVB11,"R$ 320,00"\n');
  assert.equal(res.prices.PETR4, 38.5);
  assert.equal(res.prices.IVVB11, 320);
});

test('segurança: todos os hosts de fetch() em js/*.js estão liberados no connect-src da CSP', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const cspMatch = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
  assert.ok(cspMatch, 'CSP meta tag deve existir em index.html');
  const connectDir = cspMatch[1].split(';').map((s) => s.trim()).find((s) => s.startsWith('connect-src '));
  assert.ok(connectDir, 'connect-src deve existir na CSP');
  const allowed = connectDir.slice('connect-src '.length).split(/\s+/);

  const jsDir = path.join(ROOT, 'js');
  const hosts = new Set();
  for (const file of fs.readdirSync(jsDir).filter((f) => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(jsDir, file), 'utf8');
    for (const m of src.matchAll(/fetch\(\s*['"]https:\/\/([^/'"]+)/g)) {
      hosts.add(m[1]);
    }
    if (src.includes("wikipedia.org/w/api.php")) {
      hosts.add('pt.wikipedia.org');
      hosts.add('en.wikipedia.org');
    }
  }
  assert.ok(hosts.size > 0, 'Deve encontrar hosts externos em fetch()');
  for (const host of hosts) {
    const ok = allowed.some((entry) => entry === 'https://' + host || (entry.startsWith('https://*.') && host.endsWith(entry.slice('https://*'.length))));
    assert.ok(ok, `Host https://${host} usado em fetch() não está liberado no connect-src da CSP`);
  }
});

test('design: style.css usa tokens sem cor solta #b9b3a2, preserva opacidade de placeholders e tem @media print', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css', 'style.css'), 'utf8');
  assert.ok(!css.includes('#b9b3a2'), 'Cor fixa #b9b3a2 deve ser substituída por token derivado de --sideink');
  assert.ok(css.includes('.in::placeholder{color:var(--mute);opacity:1}'), 'Placeholders devem usar --mute com opacity: 1');
  assert.ok(css.includes('@media print{'), 'Folha de impressão @media print deve estar presente');
});

test('core: withTimeout resolve resultado e limpa timer', async () => {
  const res = await app.withTimeout(500, async (signal) => {
    assert.ok(signal === undefined || typeof signal.aborted === 'boolean');
    return 42;
  });
  assert.equal(res, 42);
});

test('core: goalTracks e taskPaused respeitam meta arquivada, vínculo e série', () => {
  const prevTasks = app.S.tasks;
  const prevMetas = app.S.metas;
  const prevLnk = app.S.lnk;
  try {
    app.S.metas = [
      { id: 'm1', archived: true, pausedTaskIds: ['t1'], kr: [{ ty: 'pj', ref: 'Casa' }] },
      { id: 'm2', archived: false, kr: [] }
    ];
    app.S.lnk = [{ a: 'mt:m1', b: 'tk:t3' }];
    app.S.tasks = [
      { id: 't1', done: false },
      { id: 't2', done: false, pj: 'Casa' },
      { id: 't3', done: false },
      { id: 't4', done: false, mt: 'm2' },
      { id: 't5', done: false, seriesId: 's1' },
      { id: 't6', done: true, seriesId: 's1', archived: true }
    ];
    assert.equal(app.goalTracks(app.S.metas[0], app.S.tasks[1]), true);
    assert.equal(app.goalTracks(app.S.metas[0], app.S.tasks[2]), true);
    assert.equal(app.taskPaused(app.S.tasks[0]), true);
    assert.equal(app.taskPaused(app.S.tasks[1]), true);
    assert.equal(app.taskPaused(app.S.tasks[2]), true);
    assert.equal(app.taskPaused(app.S.tasks[3]), false);
    assert.equal(app.taskPaused(app.S.tasks[4]), true);
  } finally {
    app.S.tasks = prevTasks;
    app.S.metas = prevMetas;
    app.S.lnk = prevLnk;
  }
});

test('financas: applyRules categoriza lançamentos respeitando prioridade e modo sobrescrever', () => {
  const prevFin = app.S.fin;
  try {
    app.S.fin = {
      acc: [{ id: 'main', n: 'Conta', ty: 'cc', ini: 0 }],
      tx: [
        { id: '1', k: 'out', t: 'UBER *TRIP', v: 25, cat: 'Outros', d: '2026-11-20', ac: 'main' },
        { id: '2', k: 'out', t: 'UBER EATS', v: 60, cat: 'Lazer', d: '2026-11-20', ac: 'main' }
      ],
      rules: [
        { id: 'r1', ty: 'out', md: 'c', m: 'uber eats', cat: 'Alimentação', sub: 'Delivery', on: true },
        { id: 'r2', ty: 'out', md: 'c', m: 'uber', cat: 'Transporte', sub: 'App', on: true }
      ]
    };
    const changedAuto = app.applyRules(false);
    assert.equal(changedAuto, 1);
    assert.equal(app.S.fin.tx[0].cat, 'Transporte');
    assert.equal(app.S.fin.tx[1].cat, 'Lazer');

    const changedAll = app.applyRules(true);
    assert.equal(changedAll, 1);
    assert.equal(app.S.fin.tx[1].cat, 'Alimentação');
    assert.equal(app.S.fin.tx[1].sub, 'Delivery');
  } finally {
    app.S.fin = prevFin;
  }
});

test('core: storageSummary exibe uso de armazenamento', () => {
  const html = app.storageSummary();
  assert.ok(html.includes('data-storage-usage'));
  assert.ok(html.includes('Espaço usado neste navegador:'));
});

test('core: saveUI persiste apenas chaves leves de navegação em hub-ui', () => {
  const prevView = app.S.view;
  try {
    app.S.view = 'financas';
    app.saveUI();
    const ui = JSON.parse(app.localStorage.getItem('hub-ui'));
    assert.equal(ui.view, 'financas');
    assert.equal('tasks' in ui, false);
    assert.equal('fin' in ui, false);
  } finally {
    app.S.view = prevView;
  }
});

test('sync: DOMS particiona todas as chaves de SK sem omissões ou duplicidades', () => {
  const all = Object.values(app.DOMS).flat();
  assert.equal(all.length, app.SK.length);
  assert.deepEqual([...new Set(all)].sort(), [...app.SK].sort());
});

test('financas: finArchiveYear consolida saldo nas contas e preserva ano atual', () => {
  const prevFin = app.S.fin;
  try {
    app.S.fin = {
      acc: [
        { id: 'c1', n: 'Conta', ty: 'cc', ini: 100 },
        { id: 'c2', n: 'Reserva', ty: 'cc', ini: 0 }
      ],
      tx: [
        { id: '1', k: 'in', v: 500, d: '2024-03-10', ac: 'c1' },
        { id: '2', k: 'out', v: 120.5, d: '2024-06-15', ac: 'c1' },
        { id: '3', k: 'tr', v: 80, d: '2024-09-01', ac: 'c1', to: 'c2' },
        { id: '4', k: 'out', v: 50, d: '2026-11-10', ac: 'c1' }
      ]
    };
    assert.equal(app.finArchiveYear(2026), false); // ano atual não arquiva
    assert.equal(app.finArchiveYear(2024), true);
    assert.equal(app.S.fin.acc[0].ini, 100 + 500 - 120.5 - 80); // 399.5
    assert.equal(app.S.fin.acc[1].ini, 80);
    assert.equal(app.S.fin.tx.length, 1);
    assert.equal(app.S.fin.tx[0].id, '4');
    assert.equal(app.S.fin.archives[0].year, 2024);
    assert.equal(app.S.fin.archives[0].count, 3);
  } finally {
    app.S.fin = prevFin;
  }
});

test('core: gzipStr e ungzipStr preservam texto e mantêm compatibilidade com texto simples', async () => {
  const sample = 'Meu Hub — '.repeat(80);
  const packed = await app.gzipStr(sample);
  const restored = await app.ungzipStr(packed);
  assert.equal(restored, sample);
  assert.equal(await app.ungzipStr('{"plain":true}'), '{"plain":true}');
});

test('core: diaArchiveYear arquiva anos anteriores e preserva o ano atual', () => {
  const prevDia = app.S.dia;
  const prevArch = app.S.diaArchives;
  try {
    app.S.dia = {
      '2024-05-01': { a: 'Dia antigo 1', m: 4 },
      '2024-12-31': { a: 'Dia antigo 2', m: 5 },
      '2026-11-20': { a: 'Hoje', m: 4 }
    };
    app.S.diaArchives = [];
    assert.equal(app.diaArchiveYear(2026), false);
    assert.equal(app.diaArchiveYear(2024), true);
    assert.deepEqual(Object.keys(app.S.dia), ['2026-11-20']);
    assert.equal(app.S.diaArchives[0].year, 2024);
    assert.equal(app.S.diaArchives[0].count, 2);
  } finally {
    app.S.dia = prevDia;
    app.S.diaArchives = prevArch;
  }
});

test('core: gzipBin e ungzipVal preservam texto em Uint8Array e mantêm compatibilidade', async () => {
  const sample = 'Armazenamento Meu Hub — '.repeat(60);
  const packed = await app.gzipBin(sample);
  assert.equal(packed.__gz, 1);
  assert.ok(ArrayBuffer.isView(packed.b));
  assert.equal(await app.ungzipVal(packed), sample);
  const legacy = await app.gzipStr(sample);
  assert.equal(await app.ungzipVal(legacy), sample);
});

test('core: idbKey isola chaves por uid e suporta escopo global', () => {
  const prevUid = app.SY.uid;
  try {
    app.SY.uid = '';
    assert.equal(app.idbKey('hub-v1'), 'local:hub-v1');
    app.SY.uid = 'user123';
    assert.equal(app.idbKey('hub-v1'), 'user123:hub-v1');
    assert.equal(app.idbKey('acct-A', true), 'global:acct-A');
  } finally {
    app.SY.uid = prevUid;
  }
});

test('sync: saveSY omite last e domLast do localStorage preservando em memória', () => {
  const prevLast = app.SY.last;
  const prevDom = app.SY.domLast;
  try {
    app.SY.last = '{"tasks":[]}';
    app.SY.domLast = { core: '{"tasks":[]}' };
    app.saveSY();
    const raw = JSON.parse(app.localStorage.getItem('hub-sync'));
    assert.equal('last' in raw, false);
    assert.equal('domLast' in raw, false);
    assert.equal(raw.hasBase, true);
    assert.equal(app.SY.last, '{"tasks":[]}');
  } finally {
    app.SY.last = prevLast;
    app.SY.domLast = prevDom;
  }
});

test('financas: novas categorias, desambiguação no dicionário e histórico por descrição limpa', () => {
  for (const c of ['Compras', 'Férias', 'Serviços', 'Pets', 'Impostos e taxas']) {
    assert.ok(app.FC.includes(c), `FC deve incluir ${c}`);
  }
  assert.equal(app.dictCat('PAG*MERCADOLIVRE'), 'Compras');
  assert.equal(app.dictSub('PAG*MERCADOLIVRE', 'out', 'Compras'), 'Online');
  assert.equal(app.dictCat('Shopee Brasil'), 'Compras');
  assert.equal(app.dictCat('Renner Shopping'), 'Compras');
  assert.equal(app.dictSub('Renner Shopping', 'out', 'Compras'), 'Vestuário');
  assert.equal(app.dictCat('Uber Eats'), 'Alimentação');
  assert.equal(app.dictCat('Uber One'), 'Assinaturas');
  assert.equal(app.dictCat('Passagem aerea Latam'), 'Férias');
  assert.equal(app.dictSub('Passagem aerea Latam', 'out', 'Férias'), 'Passagens');
  assert.equal(app.dictCat('Airbnb Hospedagem'), 'Férias');
  assert.equal(app.dictSub('Airbnb Hospedagem', 'out', 'Férias'), 'Hospedagem');
  assert.equal(app.dictCat('Barbearia Central'), 'Serviços');
  assert.equal(app.dictCat('Petz Racao'), 'Pets');
  assert.equal(app.dictCat('IOF compra internacional'), 'Impostos e taxas');
  assert.equal(app.dictCat('Kalunga'), 'Educação');

  const prevFin = JSON.stringify(app.S.fin);
  try {
    app.S.fin = {
      acc: [{ id: 'main', n: 'Conta principal', ty: 'cc', ini: 0 }],
      rec: [], recDismiss: [], rules: [], bud: {}, budHist: {}, goals: [], prules: [], split: [], bills: [],
      tx: [{ id: 'h1', k: 'out', t: 'Joao Silva', v: 50, cat: 'Serviços', sub: 'Manutenção', d: '2026-11-01', ac: 'main' }]
    };
    const h = app.histCat('Pagamento com Pix Joao Silva', 'out');
    assert.equal(h.cat, 'Serviços');
    assert.equal(h.sub, 'Manutenção');
  } finally {
    app.S.fin = JSON.parse(prevFin);
  }
});

test('core: save() despeja snapshots antigos ao atingir QuotaExceededError e restaura se falhar', () => {
  const prevSet = app.localStorage.setItem;
  const prevSnaps = app.localStorage.getItem('hub-snaps');
  const prevHub = app.localStorage.getItem('hub-v1');
  try {
    app.localStorage.setItem('hub-snaps', JSON.stringify([{ t: 2, d: {} }, { t: 1, d: {} }]));
    let failCount = 0;
    app.localStorage.setItem = (k, v) => {
      if (k === 'hub-v1' && failCount < 1) {
        failCount++;
        const err = new Error('quota');
        err.name = 'QuotaExceededError';
        throw err;
      }
      return prevSet.call(app.localStorage, k, v);
    };
    app.S.profileName = 'TesteQuota1';
    app.save();
    assert.equal(JSON.parse(app.localStorage.getItem('hub-snaps')).length, 1);
    assert.equal(JSON.parse(app.localStorage.getItem('hub-v1')).profileName, 'TesteQuota1');

    // Agora falha todas as tentativas de gravar hub-v1: deve restaurar os snapshots originais
    app.localStorage.setItem = (k, v) => {
      if (k === 'hub-v1') {
        const err = new Error('quota');
        err.name = 'QuotaExceededError';
        throw err;
      }
      return prevSet.call(app.localStorage, k, v);
    };
    app.S.profileName = 'TesteQuota2';
    app.save();
    assert.equal(JSON.parse(app.localStorage.getItem('hub-snaps')).length, 1);
  } finally {
    app.localStorage.setItem = prevSet;
    if (prevSnaps === null) app.localStorage.removeItem('hub-snaps');
    else app.localStorage.setItem('hub-snaps', prevSnaps);
    if (prevHub === null) app.localStorage.removeItem('hub-v1');
    else app.localStorage.setItem('hub-v1', prevHub);
  }
});


test('sync: conflito identifica o campo pelo ID mesmo após reordenar itens', () => {
 const a=createAppSandbox(), conflicts=[];
 a.S.tasks=a.merge3({tasks:[{id:'a',t:'Base'}]},{tasks:[{id:'a',t:'Local'}]},{tasks:[{id:'a',t:'Remoto'}]},conflicts).tasks;
 assert.equal(conflicts.length,1);
 assert.equal(JSON.stringify(conflicts[0].path),JSON.stringify(['tasks',{id:'a'},'t']));
 a.S.tasks.unshift({id:'b',t:'Outro'});
 const target=a.conflictTarget(conflicts[0].path);
 assert.equal(target.parent.id,'a');assert.equal(target.parent[target.key],'Local');
 a.S.tasks=[];assert.equal(a.conflictTarget(conflicts[0].path),null);
});
test('sync: falha ao guardar conferência preserva registros anteriores', () => {
 const a=createAppSandbox();assert.equal(a.conflictStore([{id:'old'}]),true);
 const original=a.localStorage.setItem;a.localStorage.setItem=()=>{throw Error('quota')};
 assert.equal(a.conflictStore([{id:'new'}]),false);assert.equal(a.SY.conflicts[0].id,'old');
 a.localStorage.setItem=original;
});

test('sync: conferência preserva valores originais de listas editadas depois', () => {
 const a=createAppSandbox(),local=['original'];a.conflictStore([{id:'array',local,remote:['remoto']}]);local.push('edição');
 assert.equal(a.SY.conflicts[0].local.length,1);
});

test('tarefas: espera preserva elegibilidade, revisão e mesclagem independente', () => {
 const a=createAppSandbox(),task={id:'w',t:'Retorno',done:false,due:'2026-01-01',hd:'2026-01-01',wait:true,waitFor:'Fornecedor',waitReviewDate:'2026-01-03'};
 assert.equal(a.taskReady(task),false);assert.equal(a.taskPaused(task),false);assert.equal(a.taskWaiting(task),true);
 assert.equal(a.taskReady({...task,wait:false}),true);assert.equal(a.taskReady({...task,done:true}),false);
 const base={tasks:[{...task,wait:false}]},local={tasks:[task]},remote={tasks:[{...base.tasks[0],t:'Novo título'}]},m=a.merge3(base,local,remote,[]);
 assert.equal(m.tasks[0].wait,true);assert.equal(m.tasks[0].t,'Novo título');assert.equal(m.tasks[0].due,task.due);assert.equal(m.tasks[0].hd,task.hd);
});

test('dependências: grafo profundo termina e detecta ciclo importado, autovínculo e ID ambíguo', () => {
 const a=createAppSandbox();
 a.S.tasks=Array.from({length:6000},(_,i)=>({
  id:String(i),done:i>0,...(i<5999?{blockedBy:[String(i+1)]}:{})
 }));
 const [task,blocker]=a.S.tasks;
 assert.equal(a.taskDependencyStatus(task),'done');
 a.S.tasks.at(-1).blockedBy=[task.id];
 assert.equal(a.taskDependencyStatus(task),'cycle');
 assert.equal(a.taskReady(task),false);
 assert.equal(a.taskDependencyStatus({...task,blockedBy:[task.id]}),'cycle');
 a.S.tasks.at(-1).blockedBy=[];
 a.S.tasks.push({...blocker});
 assert.equal(a.taskDependencyStatus(task),'unavailable');
});

test('dependências: retomada vale para as conclusões conferidas, sem mudar a espera manual', () => {
 const a=createAppSandbox(),blocker={id:'b',done:true,dd:'2026-11-27',completionRevision:'primeira'},task={id:'t',blockedBy:['b']};
 a.S.tasks=[task,blocker];
 assert.equal(a.taskDependencyStatus(task),'done');
 assert.equal(a.taskReady(task),false);
 task.reviewedDependencies=a.taskDependencyReviewVersion([blocker]);
 assert.equal(a.taskReady(task),true);
 assert.equal(a.taskReady({...task,wait:true}),false);
 blocker.done=false;
 assert.equal(a.taskDependencyStatus(task),'pending');
 blocker.done=true;blocker.completionRevision='segunda';
 assert.equal(a.taskDependencyStatus(task),'done');
 assert.equal(a.taskReady(task),false);
 blocker.archived=true;
 assert.equal(a.taskDependencyStatus(task),'unavailable');
 assert.equal(a.taskPaused(task),false);
 a.S.tasks.pop();
 assert.deepEqual(task.blockedBy,['b']);
 assert.equal(a.taskDependencyStatus(task),'unavailable');
});

test('dependências: mescla adições e remoções independentes por ID e conserva ciclo resultante para conferência', () => {
 const a=createAppSandbox(),base={tasks:[
  {id:'a',t:'Original',blockedBy:['b','c']},{id:'b'},{id:'c'},{id:'d'},{id:'e'}
 ]};
 const local=structuredClone(base),remote=structuredClone(base),conflicts=[];
 local.tasks[0].blockedBy=['b','d'];remote.tasks[0].blockedBy=['b','c','e'];
 remote.tasks[0].t='Revisada';
 remote.tasks[3].blockedBy=['a'];
 const merged=a.merge3(base,local,remote,conflicts);
 assert.deepEqual(Array.from(merged.tasks[0].blockedBy),['b','d','e']);
 assert.equal(merged.tasks[0].t,'Revisada');
 assert.deepEqual(conflicts,[]);
 a.S.tasks=merged.tasks;
 assert.equal(a.taskDependencyStatus(a.S.tasks[0]),'cycle');
 assert.equal(a.taskReady(a.S.tasks[0]),false);
 const restored=a.merge3(undefined,base,local);
 assert.deepEqual(Array.from(restored.tasks[0].blockedBy),['b','c','d']);
});

test('dependências: conclusões concorrentes no mesmo dia exigem nova retomada nas duas ordens de mesclagem', () => {
 const a=createAppSandbox(),date='2026-11-27';
 const base={tasks:[{id:'b',done:true,dd:date,completionRevision:'base'},{id:'t',blockedBy:['b']}]};
 const local=structuredClone(base),remote=structuredClone(base);
 local.tasks[0].completionRevision='local';
 remote.tasks[0].completionRevision='remote';
 local.tasks[1].reviewedDependencies=a.taskDependencyReviewVersion([local.tasks[0]]);
 const results=[[local,remote],[remote,local]].map(([left,right])=>{
  const merged=a.merge3(base,left,right,[]);
  a.S.tasks=merged.tasks;
  return {revision:merged.tasks[0].completionRevision,status:a.taskDependencyStatus(merged.tasks[1]),ready:a.taskReady(merged.tasks[1])};
 });
 assert.deepEqual(results[0],results[1]);
 assert.equal(results[0].status,'done');
 assert.equal(results[0].ready,false);
 assert.ok(!['base','local','remote'].includes(results[0].revision));
 a.S.tasks[1].reviewedDependencies=a.taskDependencyReviewVersion([a.S.tasks[0]]);
 assert.equal(a.taskReady(a.S.tasks[1]),true);
});

test('dependências: mesclagem de cópias repete conclusões conhecidas sem invalidar revisão', () => {
 const a=createAppSandbox(),date='2026-11-27';
 const copy=revision=>{
  const blocker={id:'b',done:true,dd:date,completionRevision:revision};
  return {tasks:[blocker,{id:'t',blockedBy:['b'],reviewedDependencies:a.taskDependencyReviewVersion([blocker])}]};
 };
 const left=copy('local'),right=copy('remota'),newer=copy('nova');
 const join=(l,r)=>a.merge3(undefined,l,r,[]);
 const merged=join(left,right),revision=merged.tasks[0].completionRevision;
 assert.equal(join(right,left).tasks[0].completionRevision,revision);
 merged.tasks[1].reviewedDependencies=a.taskDependencyReviewVersion([merged.tasks[0]]);
 for(const source of [left,right,merged]){
  for(const [local,remote] of [[merged,source],[source,merged]]){
   const repeated=join(local,remote);
   a.S.tasks=repeated.tasks;
   assert.equal(repeated.tasks[0].completionRevision,revision);
   assert.equal(a.taskReady(repeated.tasks[1]),true);
  }
 }
 const updated=join(merged,newer);
 assert.equal(updated.tasks[0].completionRevision,join(left,join(right,newer)).tasks[0].completionRevision);
 assert.notEqual(updated.tasks[0].completionRevision,revision);
 a.S.tasks=updated.tasks;
 assert.equal(a.taskDependencyStatus(updated.tasks[1]),'done');
 assert.equal(a.taskReady(updated.tasks[1]),false);
});

test('dependências: leitura de cadeia inteira reutiliza o índice e o grafo, com conferência posterior atualizada', () => {
 const a=createAppSandbox(),count=6000;
 let idReads=0,edgeReads=0,tail=[];
 a.S.tasks=Array.from({length:count},(_,i)=>({
  get id(){idReads++;return String(i)},
  get blockedBy(){edgeReads++;return i<count-1?[String(i+1)]:tail}
 }));
 a.readTaskDependencies(()=>{
  for(const task of a.S.tasks.slice(0,-1))assert.equal(a.taskDependencyStatus(task),'pending');
  for(const task of a.S.tasks.slice(0,-1))assert.equal(a.taskReady(task),false);
 });
 assert.ok(idReads<count*10,`índice lido ${idReads} vezes`);
 assert.ok(edgeReads<count*7,`vínculos lidos ${edgeReads} vezes`);
 tail=['3000'];
 assert.equal(a.taskDependencyStatus(a.S.tasks[0]),'cycle');
 a.readTaskDependencies(()=>{
  for(const task of a.S.tasks)assert.equal(a.taskDependencyStatus(task),'cycle');
 });
 tail=[];
 assert.equal(a.taskDependencyStatus(a.S.tasks[0]),'pending');

 const duplicate={id:'duplicate',blockedBy:['middle']},middle={id:'middle',done:true,blockedBy:['duplicate']};
 a.S.tasks=[duplicate,{id:'duplicate'},middle,{id:'other',blockedBy:['middle']}];
 a.readTaskDependencies(()=>{
  assert.equal(a.taskDependencyStatus(duplicate),'cycle');
  assert.equal(a.taskDependencyStatus(middle),'unavailable');
  assert.equal(a.taskDependencyStatus(a.S.tasks[3]),'done');
 });
});
