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
o = run(['setup', '--mix', 'msf:60,unicef:40', '--rate', 'standard', '--bucket', '10', '--since', 'month']);
assert.match(o, /Your tree is planted/);
assert.match(o, /for Ärzte ohne Grenzen · then UNICEF Deutschland/);
assert.match(o, /attention v0\.4\.0/);
assert.match(o, /below your existing status line/);
assert.match(o, /Old versions of the attention status line were removed/);
assert.ok(!fs.existsSync(path.join(legacy, 'statusline.mjs')), 'legacy file removed');
assert.deepEqual(json('statusline-original.json'), { type: 'command', command: 'echo my-line', padding: 1 }, 'own line unwrapped');
assert.equal(settings().model, 'opus');
assert.equal(settings().statusLine.padding, 1);
let ledger = json('ledger.json');
assert.deepEqual(ledger.counted, { input: 5350, output: 1450, cacheWrite: 1000, cacheRead: 30000 }, 'dedupe + delta + since');
assert.deepEqual(json('config.json').mix, { msf: 60, unicef: 40 });
let line = statusline();
assert.match(line, /^my-line\n/);
assert.match(line, /attention · €0\.00 \/ €10/);
assert.match(line, /for Ärzte ohne Grenzen · then UNICEF/);
ok('setup counts, dedupes, sets up the status line after the existing one');

// --- exclude a project: recount from scratch ---
run(['config', 'exclude', 'code/work']);
run(['setup', '--since', 'month']);
assert.equal(json('ledger.json').counted.input, 350, 'work project excluded');
ok('excluded projects are not counted');

// --- stop hook: incremental append ---
fs.appendFileSync(s1, msg('msg_c', U(1000, 0, 0, 0)) + '\n' + '{"type":"assistant","partial');
stop();
assert.equal(json('ledger.json').counted.input, 1350);
fs.appendFileSync(s1, 'line"}\n');
stop();
assert.equal(json('ledger.json').counted.input, 1350);
ok('stop hook reads only new complete lines');

// --- pause / resume ---
run(['pause']);
fs.appendFileSync(s1, msg('msg_p', U(7777, 0, 0, 0)) + '\n');
stop();
assert.equal(json('ledger.json').counted.input, 1350, 'not counted while paused');
assert.match(statusline(), /paused/);
run(['resume']);
ok('pause and resume');

// --- a full bucket: one warm notice, fruit in the tree ---
run(['simulate', '--eur', '6']);
assert.match(statusline(), /▰▰▰▰▰▰▱▱▱▱ 60%/);
o = run(['simulate', '--eur', '3.99']);
assert.match(o, /attention · €9\.99 \/ €10/);
assert.equal(stop(), '', 'below the bucket: no notice');
fs.appendFileSync(s1, msg('msg_d', U(0, 2_000_000, 0, 0)) + '\n'); // 10M weighted tokens = €0.50
o = stop();
assert.equal(JSON.parse(o).systemMessage, "attention: you've filled a €10.00 bucket for Ärzte ohne Grenzen. Donate it whenever you like: /attention:donate");
assert.equal(stop(), '', 'notice only once');
const sessionStart = () => run(['hook', 'session-start'], '{}');
const waiting = 'attention: your €10.00 for Ärzte ohne Grenzen is still waiting. No rush: /attention:donate';
assert.equal(JSON.parse(sessionStart()).systemMessage, waiting, 'the next session reminds after the notice');
assert.equal(JSON.parse(sessionStart()).systemMessage, waiting, 'and so does every new session until the bucket is donated');
assert.match(statusline(), /ready for Ärzte ohne Grenzen/);
o = run(['status']);
assert.match(o, /you've filled a €10\.00 bucket for Ärzte ohne Grenzen/);
assert.ok(!/bears fruit/.test(o), 'no more "your tree bears fruit"');
assert.match(o, /```\n.*●.*attention · €10\.\d\d ready for Ärzte ohne Grenzen/, 'fruit in the monochrome card');
ok('bucket notice once, fruit in tree');

// --- one card: the status command shows the same text rows as the status line ---
const textOf = (rows) => rows.map((r) => r.slice(9).trim());
const cardRows = o.split('```')[1].split('\n').slice(1, 4);
assert.deepEqual(textOf(cardRows), textOf(statusline().split('\n').slice(1)), 'same card in command and status line');
assert.match(o, /14 days {2}[ ▁▂▃▄▅▆▇█]{14} {2}peak €/, '14-day sparkline');
assert.ok(fs.existsSync(path.join(env.ATTENTION_HOME, 'card.mjs')), 'card.mjs copied for the status line');
const rawRows = execFileSync(process.execPath, [path.join(env.ATTENTION_HOME, 'statusline.mjs')], { input: '{}', encoding: 'utf8', env: { ...env, ATTENTION_HOME: '' } }).split('\n').slice(1);
assert.ok(rawRows.every((r) => r.startsWith('\x1b[0m')), 'status line rows never start with a space (Claude Code trims it)');
ok('one card renderer for status line and commands, sparkline');

// --- donate one bucket: the website's page, the charity's reference, no local page ---
o = run(['donate']);
assert.match(o, /\*\*€10\.00\*\* for \*\*Ärzte ohne Grenzen\*\*\./);
assert.match(o, /\[donation page\]\(https:\/\/home\.cit\.tum\.de\/~wilk\/hack26\/donate\/msf\/\?amount=10\.00\)/);
assert.match(o, /DE72 3702 0500 0009 7097 00/);
assert.match(o, /Reference `Spende`/);
assert.ok(!fs.existsSync(path.join(env.ATTENTION_HOME, 'donation.html')), 'no local donation page');
const qrJson = json('qr.json');
assert.equal(qrJson.reference, 'Spende');
assert.match(qrJson.parts[0].svg, /<svg/);
assert.match(statusline(), /on its way/);
assert.match(run(['donate']), /still open/, 'one open transfer at a time');
fs.appendFileSync(s1, msg('msg_e', U(2_000_000, 0, 0, 0)) + '\n'); // €0.10 after donate
stop();
o = run(['done']);
assert.match(o, /Thank you/);
assert.match(o, /Recorded \*\*€10\.00\*\* for \*\*Ärzte ohne Grenzen\*\*/);
assert.match(o, /The next bucket goes to \*\*UNICEF Deutschland\*\* · €0\.59 of €10\.00/, 'the rest carries over');
assert.equal(json('summary.json').charity, 'UNICEF');
assert.equal(sessionStart(), '', 'no reminder once the bucket is donated');
o = run(['status']);
assert.match(o, /until this bucket for UNICEF Deutschland is full/);
ok('donate one bucket via the website, done picks the next charity, the rest carries over');

// --- several full buckets: one at a time, each to the charity furthest below its share ---
run(['simulate', '--eur', '40']);
o = run(['donate']);
assert.match(o, /\*\*€10\.00\*\* for \*\*UNICEF Deutschland\*\*\. 4 buckets are full; the next one goes to Ärzte ohne Grenzen\./);
run(['done']);
for (let i = 0; i < 3; i += 1) { run(['donate']); run(['done']); }
const given = {};
for (const d of json('ledger.json').donations) given[d.charityId] = (given[d.charityId] || 0) + d.amount;
assert.deepEqual(given, { msf: 30, unicef: 20 }, 'five buckets split 60/40');
ok('several buckets: one per transfer, the mix stays on target');

// --- favorites rebalance the mix; config sets it directly ---
o = run(['favorites', 'add', 'welthungerhilfe']);
assert.match(o, /added Welthungerhilfe\. Mix: Ärzte ohne Grenzen 40% · UNICEF Deutschland 27% · Welthungerhilfe 33%/);
o = run(['config', 'mix', 'msf:50,unicef:30,welthungerhilfe:20']);
assert.match(o, /mix → Ärzte ohne Grenzen 50% · UNICEF Deutschland 30% · Welthungerhilfe 20%/);
o = run(['favorites', 'remove', 'unicef']);
assert.match(o, /removed UNICEF Deutschland\. Mix: Ärzte ohne Grenzen 71% · Welthungerhilfe 29%/);
run(['config', 'mix', 'msf:50,unicef:30,welthungerhilfe:20']);
ok('favorites rebalance the mix, config mix sets it');

// --- impact and history ---
o = run(['impact']);
assert.match(o, /€50\.00 given\*\* in 5 transfers/);
assert.match(o, /```\nÄrzte ohne Grenzen ★50% +█+[▏▎▍▌▋▊▉]? +€30\.00 +60%/, 'bar chart with targets, largest first');
assert.match(o, /Welthungerhilfe ★20% +€0\.00 +0%/);
const month = new Date().toLocaleString('en-US', { month: 'short' });
assert.match(o, new RegExp(`\\n${month}  █{20}  €50\\.00\\n`), 'month bars');
o = run(['history']);
assert.match(o, /\| Date \| Organization \| Amount \| Reference \|/);
o = run(['history', 'export']);
const csv = fs.readFileSync(path.join(env.ATTENTION_HOME, 'donations.csv'), 'utf8');
assert.equal(csv.trim().split('\n').length, 6);
ok('impact per favorite with targets, history, CSV export');

// --- the Desktop app gets tables instead of code-block charts ---
const desk = (args) => execFileSync(process.execPath, [cli, ...args], { env: { ...env, ATTENTION_SURFACE: undefined, CLAUDE_CODE_ENTRYPOINT: 'claude-desktop' }, encoding: 'utf8' });
o = desk(['impact']);
assert.ok(!o.includes('```'), 'no code block on desktop');
assert.match(o, /\| Ärzte ohne Grenzen \| €30\.00 \| `█+[▏▎▍▌▋▊▉]?` 60% \| 50% \|/);
assert.match(o, /\| Month \| Given \|/);
o = desk(['status']);
assert.ok(!o.includes('```'), 'no code block on desktop');
assert.match(o, /\| Today \| Last 14 days \| Given \|/);
assert.match(o, /\*\*€\d+\.\d\d\*\* of a €10\.00 bucket `[▰▱]{10}`/);
ok('desktop layout for status and impact');

// --- status line styles ---
run(['config', 'statusline', 'compact']);
assert.equal(statusline().split('\n').length, 2, 'user line + one compact line');
run(['config', 'statusline', 'tree']);
assert.equal(statusline().split('\n').length, 4, 'user line + three tree rows');
ok('status line styles');

// --- help, version, validation ---
assert.match(run(['help']), /\/attention:impact/);
assert.match(run(['charities']), /`light` €0\.025 · `standard` €0\.05 · `generous` €0\.10 · `committed` €0\.25/, 'rates keep their third decimal');
assert.match(run(['config', 'rate', 'light']), /rate → €0\.025 per 1M weighted tokens \(light\)/);
run(['config', 'rate', 'standard']);
assert.match(run(['version']), /0\.4\.0/);
assert.match(run(['favorites', 'add', 'nope']), /Unknown charity "nope"/);
assert.match(run(['config', 'mix', 'msf:50,unicef:40']), /add up to 90%/);
assert.match(run(['config', 'rate', 'cheap']), /Unknown rate/);
assert.match(run(['config', 'bucket', '0']), /between €1/);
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

// --- daily history is booked by message date ---
const localDay = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const twoDaysAgo = Date.now() - 2 * 864e5;
fs.appendFileSync(s1, msg('msg_old_day', U(4_000_000, 0, 0, 0), new Date(twoDaysAgo).toISOString()) + '\n');
run(['setup', '--since', localDay(Date.now() - 5 * 864e5)]);
ledger = json('ledger.json');
assert.equal(ledger.daily[localDay(twoDaysAgo)], 4_000_000, 'booked to the day the message was sent');
ok('daily history by message date');

// --- state never contains transcript text ---
for (const f of fs.readdirSync(env.ATTENTION_HOME)) {
  const p = path.join(env.ATTENTION_HOME, f);
  if (fs.statSync(p).isFile()) assert.ok(!fs.readFileSync(p, 'utf8').includes('secret prompt text'), f);
}
ok('no transcript text stored');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('\nAll tests passed.');
