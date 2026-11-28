// Tests for the attention panel mod. Run: claude plugin test plugins/attention
import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'attention',
  component: 'Pane',
  requestId: 'attention',
  props: {
    title: 'Attention',
    isFocused: false,
    bodyColumns: 48,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const HOME = '/tmp/attention-home'

const summary = (over: Record<string, unknown> = {}) => ({
  configured: true,
  charityName: 'Ärzte ohne Grenzen',
  amount: 12.5,
  threshold: 10,
  progress: 1,
  due: true,
  paused: false,
  ...over,
})

const ledger = (over: Record<string, unknown> = {}) => ({
  donations: [
    { charityId: 'msf', charityName: 'Ärzte ohne Grenzen', amount: 10, date: '2026-09-03T10:00:00.000Z' },
    { charityId: 'wwf', charityName: 'WWF', amount: 5, date: '2026-10-03T10:00:00.000Z' },
    { charityId: 'msf', charityName: 'Ärzte ohne Grenzen', amount: 2.5, date: '2026-11-03T10:00:00.000Z' },
  ],
  pendingDonation: null,
  ...over,
})

type Files = Record<string, unknown>

function engine(on: any, files: Files, runs: string[][] = [], afterRun?: (argv: readonly string[]) => void, stdout = '# ok', store: Record<string, unknown> = {}) {
  const clock = mock.clock(on)
  on('env.get', (_: unknown, e: { name: string }) => ({ value: e.name === 'ATTENTION_HOME' ? HOME : undefined }))
  on('session.machine', () => ({ value: { sysname: 'Darwin', release: '24', machine: 'arm64', packageManagers: [], runtimes: ['node'] } }))
  on('fs.read', (_: unknown, e: { path: string }) => {
    const name = e.path.endsWith('/data/charities.json') ? 'charities.json'
      : e.path.endsWith('/.claude-plugin/plugin.json') ? 'plugin.json' : e.path.slice(HOME.length + 1)
    if (!(name in files)) throw new Error('ENOENT')
    return { value: JSON.stringify(files[name]) }
  })
  on('fs.stat', () => ({ value: { kind: 'file', size: 1, mtimeMs: runs.length, isLink: false } }))
  on('store.get', (_: unknown, e: { key: string }) => ({ value: store[e.key] }))
  on('store.set', (_: unknown, e: { key: string, value: unknown }) => { store[e.key] = e.value; return { value: undefined } })
  on('process.run', (_: unknown, e: { argv: readonly string[] }) => {
    runs.push([...e.argv])
    afterRun?.(e.argv)
    return { value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  return clock
}

const config = { version: 3, favorites: ['msf', 'wwf'], mix: { msf: 50, wwf: 50 }, bucketCharity: 'msf', rate: 0.05, rateLabel: 'standard', bucket: 10, statuslineStyle: 'tree' }
const SURFACES = ['terminal', 'desktop'] as const
const svgAlts = async (ui: any) => (await ui.findAll({ type: 'Svg' })).map((el: any) => String(el.props.alt))

const catalog = { charities: [
  { id: 'msf', name: 'Ärzte ohne Grenzen' },
  { id: 'unicef', name: 'UNICEF Deutschland' },
  { id: 'wwf', name: 'WWF Deutschland' },
] }

const IDS = { status: 'attention', impact: 'attention-impact', history: 'attention-history', settings: 'attention-settings' } as const
const TITLES = { status: 'Status', impact: 'Impact', history: 'History', settings: 'Settings' } as const

/** Mounts one view's pane on a surface. */
function mount($: any, surface: string, which: keyof typeof IDS = 'status', props: Record<string, unknown> = {}) {
  return $.ui.mount({ ...PANE, requestId: IDS[which], props: { ...PANE.props, title: TITLES[which], ...props }, surface })
}

test('an unconfigured install points to setup', async ($, on) => {
  engine(on, {})
  for (const surface of SURFACES) {
    const ui = await mount($, surface)
    expect((await ui.find({ type: 'Text', text: /attention:setup/ }))?.text).toContain('/attention:setup')
    await ui.unmount()
  }
})

test('the Attention pane: balance, tree, 14 days, Donate', async ($, on) => {
  engine(on, { 'summary.json': summary({ today: 0.25 }), 'ledger.json': ledger(), 'config.json': config })
  for (const surface of [...SURFACES, 'vscode', 'mobile'] as const) {
    const ui = await mount($, surface)
    expect((await ui.find({ type: 'Text', text: /of €10\.00/ }))?.text).toBe('€12.50 of €10.00')
    if (surface === 'terminal') expect(await ui.find({ type: 'Text', text: /today \+€0\.25/ })).toBeDefined()
    expect(await ui.find({ key: 'donate' })).toBeDefined()
    expect(await ui.find({ key: 'done' })).toBeUndefined()
    // Just Donate, no key, no other buttons, no key hint.
    expect((await ui.find({ key: 'donate' }))?.props.hotkey).toBeUndefined()
    for (const key of ['charts', 'close', 'open-impact', 'open-settings']) expect(await ui.find({ key })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /ctrl\+x tab|Tab moves/ })).toBeUndefined()
    // One view per pane: no totals or settings here.
    expect(await ui.find({ type: 'Text', text: /Given so far/ })).toBeUndefined()
    expect(await ui.find({ key: 'rate' })).toBeUndefined()
    if (surface !== 'terminal') {
      const alts = await svgAlts(ui)
      expect(alts.some((a: string) => /100 percent/.test(a))).toBe(true)
      expect(alts.some((a: string) => a.startsWith('Last 14 days'))).toBe(true)
      // The caption is part of the chart, not a line of text under it.
      expect(await ui.find({ type: 'Text', text: /^Last 14 days/ })).toBeUndefined()
      expect((await ui.findAll({ type: 'Svg' })).map((el: any) => String(el.props.source)).find((src: string) => src.includes('Last 14 days'))).toContain('today €0.25 · peak')
    }
    await ui.unmount()
  }
})

test('the Impact pane always shows its charts', async ($, on) => {
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config })
  for (const surface of SURFACES) {
    const ui = await mount($, surface, 'impact')
    if (surface === 'terminal') {
      expect(await ui.find({ type: 'Text', text: '€17.50 given so far · 3 transfers · €12.50 waiting' })).toBeDefined()
      // The terminal draws each Progress as its label and figure over a bar.
      expect(await ui.find({ type: 'Text', text: 'Ärzte ohne Grenzen €12.50' })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: 'WWF €5.00' })).toBeDefined()
    } else {
      const alts = await svgAlts(ui)
      expect(alts).toContain('€17.50 given so far, 3 transfers, €12.50 waiting')
      expect(alts).toContain('Given per organization: Ärzte ohne Grenzen €12.50, WWF €5.00')
      expect(alts.find((a: string) => a.startsWith('Given per month'))?.split(', ')).toHaveLength(6)
    }
    expect(await ui.find({ key: 'charts' })).toBeUndefined()
    await ui.unmount()
  }
})

test('the History pane: newest first, CSV export', async ($, on) => {
  const runs: string[][] = []
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config }, runs, undefined, 'Saved 3 transfers to `/tmp/attention-home/donations.csv`.')
  for (const surface of SURFACES) {
    runs.length = 0
    const ui = await mount($, surface, 'history')
    if (surface === 'terminal') {
      const rows = (await ui.findAll({ type: 'Text', text: /^\d{4}-\d\d-\d\d/ })).map((el: any) => el.text)
      expect(rows).toHaveLength(3)
      expect(rows[0]).toMatch(/2026-11-03 +€2\.50 +Ärzte ohne Grenzen/)
      expect(rows[2]).toMatch(/2026-09-03 +€10\.00 +Ärzte ohne Grenzen/)
    } else {
      // The desktop app: given over time, then one row per transfer.
      expect((await svgAlts(ui)).some((a: string) => a.startsWith('Given over time: €17.50'))).toBe(true)
      expect((await ui.find({ key: 'tx-0' }))?.text).toBe('Nov 3Ärzte ohne Grenzen€2.50')
      expect((await ui.find({ key: 'tx-2' }))?.text).toBe('Sep 3Ärzte ohne Grenzen€10.00')
      expect(await ui.find({ type: 'Markdown' })).toBeUndefined()
    }
    await ui.press({ key: 'export' })
    expect(runs.at(-1)?.slice(2)).toEqual(['history', 'export'])
    expect((await ui.find({ type: 'Text', text: /^Saved:/ }))?.text).toBe('Saved: /tmp/attention-home/donations.csv')
    await ui.unmount()
  }
})

test('the Settings pane changes settings through the CLI', async ($, on) => {
  const runs: string[][] = []
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config }, runs)
  for (const surface of SURFACES) {
    runs.length = 0
    const ui = await mount($, surface, 'settings')
    expect(await ui.find({ key: 'donate' })).toBeUndefined()
    await ui.select({ key: 'bucket', value: '20' })
    expect(runs.at(-1)?.slice(2)).toEqual(['config', 'bucket', '20'])
    await ui.select({ key: 'rate', value: 'committed' })
    expect(runs.at(-1)?.slice(2)).toEqual(['config', 'rate', 'committed'])
    // One share changes; the others take the rest in proportion.
    await ui.select({ key: 'mix-msf', value: '70' })
    expect(runs.at(-1)?.slice(2)).toEqual(['config', 'mix', 'msf:70,wwf:30'])
    expect((await ui.find({ type: 'Text', text: /^Saved: Ärzte|^Saved: msf/ }))?.text).toContain('70%')
    await ui.unmount()
  }
})

test('favorites are part of the Settings pane', async ($, on) => {
  const runs: string[][] = []
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config, 'charities.json': catalog }, runs)
  for (const surface of SURFACES) {
    runs.length = 0
    const ui = await mount($, surface, 'settings')
    expect((await ui.find({ key: 'fav-msf' }))?.text).toBe('★ Ärzte ohne Grenzen')
    expect((await ui.find({ key: 'fav-unicef' }))?.text).toBe('☆ UNICEF Deutschland')
    await ui.press({ key: 'fav-unicef' })
    expect(runs.at(-1)?.slice(2)).toEqual(['favorites', 'add', 'unicef'])
    await ui.press({ key: 'fav-wwf' })
    expect(runs.at(-1)?.slice(2)).toEqual(['favorites', 'remove', 'wwf'])
    expect((await ui.find({ type: 'Text', text: /^Removed WWF/ }))).toBeDefined()
    await ui.unmount()
  }
})

test('Donate runs the CLI, then Done appears and runs it too', async ($, on) => {
  const files: Files = { 'summary.json': summary(), 'ledger.json': ledger() }
  const runs: string[][] = []
  engine(on, files, runs, argv => {
    if (argv.includes('donate')) {
      files['summary.json'] = summary({ awaitingConfirmation: true })
      files['ledger.json'] = ledger({ pendingDonation: { amount: 12.5, reference: 'Spende attention' } })
    }
  })
  for (const surface of SURFACES) {
    runs.length = 0
    files['summary.json'] = summary()
    files['ledger.json'] = ledger()
    const ui = await mount($, surface)
    await ui.press({ key: 'donate' })
    expect(runs).toHaveLength(1)
    expect(runs[0]?.[0]).toBe('node')
    expect(runs[0]?.[1]).toMatch(/scripts\/attention\.mjs$/)
    expect(runs[0]?.[2]).toBe('donate')
    expect((await ui.find({ type: 'Text', text: /Waiting for your transfer/ }))?.text).toContain('€12.50')
    expect((await ui.find({ type: 'Text', text: /QR code is ready/ }))).toBeDefined()
    expect(await ui.find({ key: 'donate' })).toBeUndefined() // Done or Cancel now
    expect(await ui.find({ key: 'cancel' })).toBeDefined()
    await ui.press({ key: 'done' })
    expect(runs[1]?.[2]).toBe('done')
    expect((await ui.find({ type: 'Text', text: /Thank you/ }))).toBeDefined()
    await ui.unmount()
  }
})

test('an error from the CLI shows as one line', async ($, on) => {
  engine(on, { 'summary.json': summary({ amount: 0.5, progress: 0.05, due: false }), 'ledger.json': ledger() }, [], undefined, '**attention:** Nothing to donate yet: the balance is `€0.00`.')
  const ui = await mount($, 'terminal')
  await ui.press({ key: 'donate' })
  expect((await ui.find({ type: 'Text', text: /Nothing to donate/ }))?.text).toBe('Nothing to donate yet: the balance is €0.00.')
  await ui.unmount()
})

test('Close closes its own pane (terminal only)', async ($, on) => {
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config })
  const closed: string[] = []
  on('ui.close', (_: unknown, e: { id: string }) => { closed.push(e.id); return { value: undefined } })
  for (const which of ['impact', 'history', 'settings'] as const) {
    // The terminal has a Close button; the desktop app has its own close mark.
    const desk = await mount($, 'desktop', which)
    expect(await desk.find({ key: 'close' })).toBeUndefined()
    await desk.unmount()
    const ui = await mount($, 'terminal', which)
    expect((await ui.find({ key: 'close' }))?.props.role).toBe('dismiss')
    await ui.press({ key: 'close' })
    await ui.unmount()
  }
  expect(closed).toEqual(['attention-impact', 'attention-history', 'attention-settings'])
})

test('the desktop widget draws a glance without buttons', async ($, on) => {
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger() })
  const ui = await mount($, 'desktop', 'status', { placement: 'widget', anchoredEdges: ['bottom', 'right'] })
  expect((await ui.find({ type: 'Text', text: /€12\.50 \/ €10\.00/ }))).toBeDefined()
  expect((await ui.find({ type: 'Text', text: /Ready to donate/ }))).toBeDefined()
  expect(await ui.find({ key: 'donate' })).toBeUndefined()
  await ui.unmount()
})

test('/attention:panel opens Status; each command opens its own pane', async ($, on) => {
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config })
  const opened: any[] = []
  const beneath: string[] = []
  on('ui.open', (_: unknown, e: unknown) => { opened.push(e); return { value: { isPlaced: true } } })
  on('command.run', (_: unknown, e: { command: string, args: string }) => { beneath.push(`${e.command} ${e.args}`); return { value: { text: 'markdown' } } })
  const result = JSON.stringify(await $.command.run({ command: 'attention:panel', args: '' }))
  expect(result).toContain('Status opened')
  expect(result).not.toContain('attention:') // Claude Code adds the plugin's name itself
  expect(opened).toEqual([{ id: 'attention', title: 'Status', focus: true, closeOnEscape: true }])
  for (const [command, id, title] of [['attention:status', 'attention', 'Status'], ['attention:impact', 'attention-impact', 'Impact'], ['attention:history', 'attention-history', 'History'], ['attention:config', 'attention-settings', 'Settings']]) {
    expect(JSON.stringify(await $.command.run({ command, args: '' }))).toContain(`${title} opened`)
    expect(opened.at(-1)).toEqual({ id, title, focus: true, closeOnEscape: true })
  }
  await $.command.run({ command: 'attention:config', args: 'rate generous' })
  await $.command.run({ command: 'attention:history', args: 'export' })
  expect(beneath).toEqual(['attention:config rate generous', 'attention:history export'])
  expect(opened).toHaveLength(5)
})

test('an open transfer shows its QR code inline on desktop, a link in the terminal', async ($, on) => {
  engine(on, {
    'summary.json': summary({ awaitingConfirmation: true }),
    'ledger.json': ledger({ pendingDonation: { charityId: 'msf', amount: 12.5, reference: 'Spende attention X' } }),
    'plugin.json': { name: 'attention', homepage: 'https://example.org/site/' },
    'qr.json': { reference: 'Spende attention X', parts: [{ name: 'Ärzte ohne Grenzen', holder: 'Ärzte ohne Grenzen e.V.', iban: 'DE72 3702 0500 0009 7097 00', amount: 12.5, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>' }] },
  })
  const desk = await mount($, 'desktop')
  expect(await svgAlts(desk)).toContain('GiroCode for €12.50 to Ärzte ohne Grenzen e.V.')
  expect(await desk.find({ type: 'Text', text: /DE72 3702/ })).toBeDefined()
  expect(await desk.find({ type: 'Markdown', text: /Open the QR page/ })).toBeUndefined()
  await desk.unmount()
  const term = await mount($, 'terminal')
  expect((await term.find({ type: 'Markdown' }))?.props.text).toBe('[Open the donation page](https://example.org/site/donate/msf/?amount=12.50)')
  await term.unmount()
})

test('every chart SVG is well-formed (no repeated attribute, which breaks the image)', async ($, on) => {
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger({ donations: [
    { charityId: 'msf', charityName: 'Ärzte ohne Grenzen', amount: 4, date: '2026-10-05T10:00:00.000Z' },
    { charityId: 'wwf', charityName: 'WWF & Co <e.V.>', amount: 8, date: '2026-11-05T10:00:00.000Z' },
  ], daily: {} }), 'config.json': config })
  const sources: string[] = []
  for (const which of ['status', 'impact', 'history'] as const) {
    const ui = await mount($, 'desktop', which)
    sources.push(...(await ui.findAll({ type: 'Svg' })).map((el: any) => String(el.props.source)))
    await ui.unmount()
  }
  expect(sources.length).toBe(6) // tree, 14 days; stats, organizations, months; over time
  for (const src of sources) {
    for (const tag of src.match(/<[a-z]+\b[^>]*>/g) || []) {
      const names = [...tag.matchAll(/\s([a-z-]+)=/g)].map((m) => m[1])
      expect(new Set(names).size).toBe(names.length)
    }
    expect(src).not.toMatch(/&(?!amp;|lt;|gt;)/)
  }
})

test('the terminal shows the keys and how to focus a pane; the desktop keeps native buttons', async ($, on) => {
  engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config })
  const term = await mount($, 'terminal', 'history')
  for (const key of ['export', 'close']) {
    const button = await term.find({ key })
    expect(button?.props.plain).toBe(true)
    expect(button?.props.hotkey).toMatch(/^[a-z]$/)
  }
  expect(await term.find({ type: 'Text', text: /ctrl\+x tab/ })).toBeDefined()
  await term.unmount()
  const focused = await mount($, 'terminal', 'history', { isFocused: true })
  expect(await focused.find({ type: 'Text', text: /Tab moves/ })).toBeDefined()
  await focused.unmount()
  const desk = await mount($, 'desktop', 'history')
  expect(await desk.find({ type: 'Text', text: /ctrl\+x tab/ })).toBeUndefined()
  // Native buttons, no key glyphs, no Close.
  expect((await desk.find({ key: 'export' }))?.props.plain).toBeUndefined()
  expect((await desk.find({ key: 'export' }))?.props.hotkey).toBeUndefined()
  expect(await desk.find({ key: 'close' })).toBeUndefined()
  await desk.unmount()
})

test('a result line goes away by itself', async ($, on) => {
  const clock = engine(on, { 'summary.json': summary(), 'ledger.json': ledger(), 'config.json': config }, [], undefined, 'Saved 3 transfers to `/tmp/attention-home/donations.csv`.')
  const ui = await mount($, 'desktop', 'history')
  await ui.press({ key: 'export' })
  expect(await ui.find({ type: 'Text', text: /^Saved:/ })).toBeDefined()
  await clock.advance(5000)
  expect(await ui.find({ type: 'Text', text: /^Saved:/ })).toBeDefined()
  await clock.advance(1500)
  expect(await ui.find({ type: 'Text', text: /^Saved:/ })).toBeUndefined()
  await ui.unmount()
})

test('Cancel drops an open transfer', async ($, on) => {
  const files: Files = { 'summary.json': summary({ awaitingConfirmation: true }), 'ledger.json': ledger({ pendingDonation: { amount: 12.5, reference: 'Spende attention' } }) }
  const runs: string[][] = []
  engine(on, files, runs, argv => {
    if (argv.includes('cancel')) {
      files['summary.json'] = summary()
      files['ledger.json'] = ledger()
    }
  })
  for (const surface of SURFACES) {
    runs.length = 0
    files['summary.json'] = summary({ awaitingConfirmation: true })
    files['ledger.json'] = ledger({ pendingDonation: { amount: 12.5, reference: 'Spende attention' } })
    const ui = await mount($, surface)
    await ui.press({ key: 'cancel' })
    expect(runs.at(-1)?.slice(2)).toEqual(['donate', 'cancel'])
    expect((await ui.find({ type: 'Text', text: /^Cancelled/ }))).toBeDefined()
    expect(await ui.find({ key: 'donate' })).toBeDefined()
    expect(await ui.find({ key: 'cancel' })).toBeUndefined()
    await ui.unmount()
  }
})
