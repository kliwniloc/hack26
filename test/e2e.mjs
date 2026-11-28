// End-to-end test with fake transcripts and a throwaway config directory.
// Run: node test/e2e.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'plugins', 'attention', 'scripts', 'attention.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'attention-test-'));
const env = {
  ...process.env,
  ATTENTION_HOME: path.join(tmp, 'attention'),
  ATTENTION_PROJECTS_DIR: path.join(tmp, 'projects'),
  ATTENTION_CLAUDE_SETTINGS: path.join(tmp, 'claude', 'settings.json'),
  ATTENTION_NO_OPEN: '1',
  ATTENTION_SURFACE: 'terminal', // the Desktop app sets CLAUDE_CODE_ENTRYPOINT; pin the layout
};
const run = (args, input = '') => execFileSync(process.execPath, [cli, ...args], { env, input, encoding: 'utf8' });
const json = (name) => JSON.parse(fs.readFileSync(path.join(env.ATTENTION_HOME, name), 'utf8'));
const settings = () => JSON.parse(fs.readFileSync(env.ATTENTION_CLAUDE_SETTINGS, 'utf8'));
const statusline = () => execFileSync(process.execPath, [path.join(env.ATTENTION_HOME, 'statusline.mjs')], { input: '{}', encoding: 'utf8', env: { ...env, ATTENTION_HOME: '' } }).replace(/\x1b\[[0-9;]*m/g, '');
const stop = () => run(['hook', 'stop'], JSON.stringify({ session_id: 's1', transcript_path: s1 }));
const ok = (msg) => console.log(`✓ ${msg}`);

// --- fake transcripts ---
const proj = path.join(env.ATTENTION_PROJECTS_DIR, '-Users-dev-code-app');
const work = path.join(env.ATTENTION_PROJECTS_DIR, '-Users-dev-code-work-secret');
fs.mkdirSync(path.join(proj, 's1', 'subagents'), { recursive: true });
fs.mkdirSync(work, { recursive: true });
const now = new Date().toISOString();
const msg = (id, u, ts = now) => JSON.stringify({
  type: 'assistant', timestamp: ts, sessionId: 's1', requestId: `req_${id}`,
  message: { id, role: 'assistant', model: 'claude-test', content: [{ type: 'text', text: 'secret prompt text' }], usage: u },
});
const U = (i, o, cw, cr) => ({ input_tokens: i, output_tokens: o, cache_creation_input_tokens: cw, cache_read_input_tokens: cr });
const s1 = path.join(proj, 's1.jsonl');
fs.writeFileSync(s1, [
  JSON.stringify({ type: 'user', timestamp: now, message: { role: 'user', content: 'hello' } }),
  msg('msg_a', U(100, 10, 1000, 10000)), // streamed: first block
  msg('msg_a', U(100, 400, 1000, 10000)), // same message, final output count
  msg('msg_b', U(200, 1000, 0, 20000)),
  msg('msg_old', U(999999, 999999, 0, 0), '2020-01-01T00:00:00Z'), // before counting start
].join('\n') + '\n');
fs.writeFileSync(path.join(proj, 's1', 'subagents', 'agent-1.jsonl'), msg('msg_sub', U(50, 50, 0, 0)) + '\n');
fs.writeFileSync(path.join(proj, 's2.jsonl'), msg('msg_b', U(200, 1000, 0, 20000)) + '\n'); // resumed copy
fs.writeFileSync(path.join(work, 'w1.jsonl'), msg('msg_work', U(5000, 0, 0, 0)) + '\n'); // excluded later

// --- before setup ---
let o = run(['hook', 'session-start'], '{}');
assert.match(JSON.parse(o).systemMessage, /attention:setup/);
assert.equal(run(['hook', 'session-start'], '{}'), '', 'onboarding notice only once');
assert.match(run(['status']), /Not set up/);
ok('onboarding');

// --- setup installs the status line: keeps the user's own, removes the v0.1 ("give") one ---
const legacy = path.join(tmp, 'give');
fs.mkdirSync(legacy, { recursive: true });
fs.writeFileSync(path.join(legacy, 'statusline.mjs'), '// old');
fs.writeFileSync(path.join(legacy, 'statusline-original.json'), JSON.stringify({ type: 'command', command: 'echo my-line', padding: 1 }));
fs.mkdirSync(path.dirname(env.ATTENTION_CLAUDE_SETTINGS), { recursive: true });
fs.writeFileSync(env.ATTENTION_CLAUDE_SETTINGS, JSON.stringify({ model: 'opus', statusLine: { type: 'command', command: `node "${path.join(legacy, 'statusline.mjs')}"`, padding: 1 } }));
o = run(['setup', '--favorites', 'msf,unicef', '--rate', 'standard', '--threshold', '10', '--since', 'month']);
assert.match(o, /Your tree is planted/);
assert.match(o, /for Ärzte ohne Grenzen · then UNICEF Deutschland/);
assert.match(o, /attention v0\.3\.0/);
assert.match(o, /below your existing status line/);
assert.match(o, /Old versions of the attention status line were removed/);
assert.ok(!fs.existsSync(path.join(legacy, 'statusline.mjs')), 'legacy file removed');
assert.deepEqual(json('statusline-original.json'), { type: 'command', command: 'echo my-line', padding: 1 }, 'own line unwrapped');
assert.equal(settings().model, 'opus');
assert.equal(settings().statusLine.padding, 1);
let ledger = json('ledger.json');
assert.deepEqual(ledger.pending, { input: 5350, output: 1450, cacheWrite: 1000, cacheRead: 30000 }, 'dedupe + delta + since');
let line = statusline();
assert.match(line, /^my-line\n/);
assert.match(line, /attention · €0\.00 \/ €10/);
assert.match(line, /for Ärzte ohne Grenzen · then UNICEF/);
ok('setup counts, dedupes, sets up the status line after the existing one');

// --- exclude a project: recount from scratch ---
run(['config', 'exclude', 'code/work']);
run(['setup', '--since', 'month']);
assert.equal(json('ledger.json').pending.input, 350, 'work project excluded');
ok('excluded projects are not counted');

// --- stop hook: incremental append ---
fs.appendFileSync(s1, msg('msg_c', U(1000, 0, 0, 0)) + '\n' + '{"type":"assistant","partial');
stop();
assert.equal(json('ledger.json').pending.input, 1350);
fs.appendFileSync(s1, 'line"}\n');
stop();
assert.equal(json('ledger.json').pending.input, 1350);
ok('stop hook reads only new complete lines');

// --- pause / resume ---
run(['pause']);
fs.appendFileSync(s1, msg('msg_p', U(7777, 0, 0, 0)) + '\n');
stop();
assert.equal(json('ledger.json').pending.input, 1350, 'not counted while paused');
assert.match(statusline(), /paused/);
run(['resume']);
ok('pause and resume');

// --- threshold notice + tree stages in the status line ---
run(['simulate', '--eur', '6']);
assert.match(statusline(), /▰▰▰▰▰▰▱▱▱▱ 60%/);
o = run(['simulate', '--eur', '3.99']);
assert.match(o, /attention · €9\.99 \/ €10/);
assert.equal(stop(), '', 'below threshold: no notice');
fs.appendFileSync(s1, msg('msg_d', U(0, 2_000_000, 0, 0)) + '\n'); // 10M units = €0.50
o = stop();
assert.match(JSON.parse(o).systemMessage, /€10\.\d\d for Ärzte ohne Grenzen/);
assert.equal(stop(), '', 'notice only once');
assert.match(statusline(), /ready for Ärzte ohne Grenzen/);
o = run(['status']);
assert.match(o, /your tree bears fruit/);
assert.match(o, /```\n.*●.*attention · €10\.\d\d ready for Ärzte ohne Grenzen/, 'fruit in the monochrome card');
ok('threshold notice once, fruit in tree');

// --- one card: the status command shows the same text rows as the status line ---
const textOf = (rows) => rows.map((r) => r.slice(9).trim());
const cardRows = o.split('```')[1].split('\n').slice(1, 4);
assert.deepEqual(textOf(cardRows), textOf(statusline().split('\n').slice(1)), 'same card in command and status line');
assert.match(o, /14 days {2}[ ▁▂▃▄▅▆▇█]{14} {2}peak €/, '14-day sparkline');
assert.ok(fs.existsSync(path.join(env.ATTENTION_HOME, 'card.mjs')), 'card.mjs copied for the status line');
const rawRows = execFileSync(process.execPath, [path.join(env.ATTENTION_HOME, 'statusline.mjs')], { input: '{}', encoding: 'utf8', env: { ...env, ATTENTION_HOME: '' } }).split('\n').slice(1);
assert.ok(rawRows.every((r) => r.startsWith('\x1b[0m')), 'status line rows never start with a space (Claude Code trims it)');
ok('one card renderer for status line and commands, sparkline');

// --- donate (rotate mode) ---
o = run(['donate']);
assert.match(o, /€10\.\d\d\*\* for \*\*Ärzte ohne Grenzen\*\*/);
assert.match(o, /DE72 3702 0500 0009 7097 00/);
const html = fs.readFileSync(path.join(env.ATTENTION_HOME, 'donation.html'), 'utf8');
assert.match(html, /<svg/);
assert.ok(!html.includes('secret prompt text'));
assert.match(statusline(), /on its way/);
fs.appendFileSync(s1, msg('msg_e', U(2_000_000, 0, 0, 0)) + '\n'); // €0.10 after donate
stop();
o = run(['done']);
assert.match(o, /Thank you/);
assert.match(o, /Next donation goes to \*\*UNICEF Deutschland\*\*/);
assert.match(o, /balance €0\.10 of €10\.00/);
assert.match(o, /\| Ärzte ohne Grenzen e\.V\. \| DE72 3702 0500 0009 7097 00 \| €10\.\d\d \|/);
assert.equal(json('summary.json').charity, 'UNICEF');
ok('donate + done, rotation, newer usage kept');

// --- favorites, split mode with weights, rounding ---
o = run(['favorites', 'add', 'welthungerhilfe']);
assert.match(o, /Added \*\*Welthungerhilfe\*\*/);
o = run(['config', 'mode', 'split', 'weights', '2,1,1', 'round', 'up']);
assert.match(o, /mode → split/);
assert.match(o, /weights → 2:1:1/);
run(['simulate', '--eur', '19.5']);
o = run(['donate']);
assert.match(o, /€20\.00\*\* for \*\*Ärzte ohne Grenzen\*\* \+ \*\*UNICEF Deutschland\*\* \+ \*\*Welthungerhilfe\*\*/);
assert.match(o, /rounded up/);
const pd = json('ledger.json').pendingDonation;
assert.deepEqual(pd.parts.map((p) => p.amount), [10, 5, 5]);
assert.equal((fs.readFileSync(path.join(env.ATTENTION_HOME, 'donation.html'), 'utf8').match(/class="card"/g) || []).length, 3);
run(['done']);
ok('split mode: weighted parts, one card per transfer, rounding up');

// --- impact and history ---
o = run(['impact']);
assert.match(o, /€30\.\d\d given\*\* in 4 transfers/);
assert.match(o, /```\nÄrzte ohne Grenzen ★ +█+[▏▎▍▌▋▊▉]? +€20\.\d\d +\d+%/, 'bar chart, largest first');
assert.match(o, /Welthungerhilfe ★ +█+[▏▎▍▌▋▊▉]? +€5\.00 +1[67]%/);
const month = new Date().toLocaleString('en-US', { month: 'short' });
assert.match(o, new RegExp(`\\n${month}  █{20}  €30\\.\\d\\d\\n`), 'month bars');
o = run(['history']);
assert.match(o, /\| Date \| Organization \| Amount \| Reference \|/);
o = run(['history', 'export']);
const csv = fs.readFileSync(path.join(env.ATTENTION_HOME, 'donations.csv'), 'utf8');
assert.equal(csv.trim().split('\n').length, 5);
ok('impact per favorite, history, CSV export');

// --- the Desktop app gets tables instead of code-block charts ---
const desk = (args) => execFileSync(process.execPath, [cli, ...args], { env: { ...env, ATTENTION_SURFACE: undefined, CLAUDE_CODE_ENTRYPOINT: 'claude-desktop' }, encoding: 'utf8' });
o = desk(['impact']);
assert.ok(!o.includes('```'), 'no code block on desktop');
assert.match(o, /\| Ärzte ohne Grenzen ★ \| €20\.\d\d \| `█+[▏▎▍▌▋▊▉]?` \d+% \|/);
assert.match(o, /\| Month \| Given \|/);
o = desk(['status']);
assert.ok(!o.includes('```'), 'no code block on desktop');
assert.match(o, /\| Today \| Last 14 days \| Given \|/);
assert.match(o, /\*\*€\d+\.\d\d\*\* of €10\.00 `[▰▱]{10}`/);
ok('desktop layout for status and impact');

// --- status line styles ---
run(['config', 'statusline', 'compact']);
assert.equal(statusline().split('\n').length, 2, 'user line + one compact line');
run(['config', 'statusline', 'tree']);
assert.equal(statusline().split('\n').length, 4, 'user line + three tree rows');
ok('status line styles');

// --- help, version, validation ---
assert.match(run(['help']), /\/attention:impact/);
assert.match(run(['version']), /0\.3\.0/);
assert.match(run(['favorites', 'add', '--custom-name', 'Mein Verein e.V.', '--custom-iban', 'DE00 1234 5678 9012 3456 78']), /not valid/);
assert.match(run(['config', 'mode', 'party']), /Mode must be/);
ok('help, version, input checks');

// --- statusline uninstall restores the original ---
run(['statusline', 'uninstall']);
assert.deepEqual(settings().statusLine, { type: 'command', command: 'echo my-line', padding: 1 });
assert.ok(!fs.existsSync(path.join(env.ATTENTION_HOME, 'card.mjs')), 'card.mjs removed');
ok('statusline uninstall restores the original');

// --- no emoji in command output or hook messages ---
for (const args of [['status'], ['impact'], ['help'], ['config'], ['history'], ['favorites']]) {
  assert.ok(!/\p{Extended_Pictographic}/u.test(run(args)), `no emoji in ${args[0]}`);
}
ok('no emoji in command output');

// --- daily history is booked by message date, and old ledgers are rebuilt once ---
const localDay = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const twoDaysAgo = Date.now() - 2 * 864e5;
fs.appendFileSync(s1, msg('msg_old_day', U(4_000_000, 0, 0, 0), new Date(twoDaysAgo).toISOString()) + '\n');
run(['setup', '--since', localDay(Date.now() - 5 * 864e5)]);
ledger = json('ledger.json');
assert.equal(ledger.daily[localDay(twoDaysAgo)], 4_000_000, 'booked to the day the message was sent');
fs.writeFileSync(path.join(env.ATTENTION_HOME, 'ledger.json'), JSON.stringify({ ...ledger, dailyByDate: undefined, daily: { [localDay(Date.now())]: 99e6 } }));
run(['status']);
assert.equal(json('ledger.json').daily[localDay(twoDaysAgo)], 4_000_000, 'pre-0.3.0 history rebuilt by message date');
assert.equal(json('ledger.json').dailyByDate, true);
ok('daily history by message date, old ledgers rebuilt');

// --- state never contains transcript text ---
for (const f of fs.readdirSync(env.ATTENTION_HOME)) {
  const p = path.join(env.ATTENTION_HOME, f);
  if (fs.statSync(p).isFile()) assert.ok(!fs.readFileSync(p, 'utf8').includes('secret prompt text'), f);
}
ok('no transcript text stored');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('\nAll tests passed.');
