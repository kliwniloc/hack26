<script>
  const firs = [[113, 80, .7], [127, 77, 1], [140, 76, .7], [156, 74, 1],
    [169, 77, .67], [173, 76, .86], [184, 79, .72], [269, 77, .72], [278, 77, 1],
    [290, 76, .76], [299, 79, 1.15]];
  const flowers = [[112, 100], [128, 92], [142, 101], [154, 97], [170, 105], [189, 92],
    [198, 99], [202, 103], [243, 101], [251, 106], [263, 97], [282, 91], [295, 101]];
  const leaves = [[203, 49, 13, 5], [220, 55, 16, 11], [252, 48, 12, 8], [266, 45, 15, 2], [271, 55, 17, 10]];
  const apples = [[199, 39], [217, 27], [223, 51], [247, 32], [261, 49]];
</script>

<div class="grove" aria-hidden="true">
  <svg viewBox="0 0 300 114" preserveAspectRatio="xMaxYMax slice" shape-rendering="crispEdges" focusable="false">
    <defs>
      <linearGradient id="grove-sky" x2="0" y2="1">
        <stop offset="0" stop-color="var(--sky)" />
        <stop offset=".8" stop-color="var(--horizon)" />
      </linearGradient>
      <path id="grove-fir" d="M0 0h1v3h1v2h1v2h1v2h-1v1h2v2h1v2h-6v2h-2v-2h-5v-2h1v-2h2V9h-1V7h1V5h1V3h1z" />
    </defs>

    <rect width="300" height="114" fill="url(#grove-sky)" />
    <path class="sun" d="M263 15h10v2h3v3h2v4h1v8h-1v4h-2v3h-3v2h-10v-2h-3v-3h-2v-4h-1v-8h1v-4h2v-3h3z" />
    <path class="moon" d="M270 15h-4v1h-3v2h-3v4h-1v8h1v4h3v2h4v1h6v-1h4v-2h2v-2h-5v-1h-3v-2h-2v-2h-1v-7h1v-3h1z" />
    <path class="stars" d="M151 13h1v1h-1zM174 29h1v1h-1zM243 10h1v1h-1zM281 13h1v1h-1zM295 28h1v1h-1zM288 42h1v1h-1zM180 16h1v1h1v1h-1v1h-1v-1h-1v-1h1z" />
    <g class="clouds">
      <path d="M133 41h5v-2h7v-3h8v-2h8v2h5v3h5v2h5v2h-7v1h-31v-1h-5zM227 25h9v-2h5v-3h8v2h6v2h6v1h6v3h-37v-1h-3z" />
      <path d="M145 47h16v1h-16zM237 30h12v1h-12z" opacity=".7" />
    </g>

    <path fill="var(--far)" d="M0 77h12v-3h10v-3h14v-3h20v1h8v2h14v4h12v2h9v-3h11v-4h9v-4h9v-3h12v-3h12v-2h13v1h14v3h9v3h12v4h19v-2h11v-3h12v-3h11v-1h20v2h12v3h14v49H0z" />
    <path fill="var(--mid)" d="M0 83h53v-2h21v-3h16v-4h16v-2h16v-1h20v1h15v2h17v3h20v3h21v-3h20v-4h17v-3h14v-1h15v1h19v44H0z" />
    <g fill="var(--pine)">
      {#each firs as [x, y, scale]}
        <use href="#grove-fir" transform="translate({x} {y - 16 * scale}) scale({scale})" />
      {/each}
    </g>
    <path fill="var(--grass)" d="M0 89h40v-3h47v-4h19v-2h22v2h22v2h26v1h20v-2h29v-3h20v-1h24v1h31v34H0z" />
    <path fill="var(--grass-light)" d="M82 99h28v-3h19v-2h16v-2h22v1h19v2h12v3h-17v2h-32v3h-22v4H89v-2h-7zM241 93h15v-2h11v-2h20v1h13v9h-22v-2h-15v1h-22z" />
    <path fill="var(--trail)" d="M230 88h10v2h-5v2h-8v2h-13v2h-4v2h6v2h10v2h7v3h-8v3h-12v3h-11v3h-50v-4h15v-3h18v-3h15v-2h-4v-2h-5v-4h7v-2h11v-2h12v-2h9z" />
    <path fill="var(--grass-shadow)" d="M212 88h12v-2h24v1h9v2h8v3h-10v2h-31v-1h-16v-2h4z" />

    <!-- The apple tree is drawn in stepped planes: bark, canopy, light, texture. -->
    <path fill="var(--bark-dark)" d="M230 54h11v10h-1v13h-1v8h3v3h6v2h-16v1h-12v-2h5v-3h2V72h-4v-5h-4v-5h-3v-6h4v3h4v4h6zM239 67h4v-5h4v-4h6v5h-4v5h-5v5h-5z" />
    <path fill="var(--bark-light)" d="M231 62h4v10h-1v12h-2v4h-5v-2h2v-6h1V69h-2v-2h3zM237 77h1v8h2v2h-3z" />
    <path fill="var(--oak-dark)" d="M182 43v-6h4v-8h6v-5h6v-5h12v-4h9v-4h21v3h9v4h8v5h6v5h6v5h6v9h3v8h-4v7h-5v5h-9v4h-12v2h-14v-3h-7v3h-13v-4h-11v-3h-9v-5h-7v-5h-5v-8z" />
    <path fill="var(--oak-mid)" d="M187 39h3v-9h6v-4h5v-5h11v-5h10v-3h17v3h9v4h9v5h5v5h5v5h5v8h2v7h-7v5h-8v3h-13v-3h-5v-4h-8v6h-8v5h-10v-3h-9v-4h-9v-4h-7v-5h-3z" />
    <path fill="var(--oak-light)" d="M193 34h5v-7h6v-4h11v-4h8v-4h16v2h8v4h7v4h5v4h-7v4h-7v-3h-11v3h-7v4h-9v-2h-4v4h-10v4h-7v-4h-4zM239 42h6v-4h9v-3h9v3h4v7h-6v3h-9v-3h-13z" />
    <path fill="var(--oak-glints)" d="M210 24h6v-2h7v2h-4v2h-9zM228 17h10v2h-10zM245 23h5v2h-5zM199 33h5v2h-5zM213 30h8v2h-8zM254 40h7v2h-7zM232 26h5v2h-5z" />
    <path fill="var(--oak-dark)" d="M197 48h9v2h5v3h-5v-2h-9zM220 42h6v2h-6zM230 49h7v2h-7zM259 52h5v2h-5zM240 35h7v2h-7z" />

    {#each apples as [x, y]}
      <rect {x} {y} width="3" height="3" fill="var(--apple)" />
    {/each}

    {#each flowers as [x, y], i}
      <g transform="translate({x} {y})">
        <path fill="var(--grass-shadow)" d="M0 0h1v2h2v1H0v1h-1V2h-1V1h1v1h1z" />
        <path fill={i % 3 ? 'var(--flower)' : 'var(--blossom)'} d="M-1-1h1v-1h1v1h1v1h-3z" />
      </g>
    {/each}
    {#each leaves as [x, y, seconds, delay]}
      <g transform="translate({x} {y})">
        <path class="leaf" style:--drift="{seconds}s" style:--delay="-{delay}s" d="M0 1h1V0h2v1H2v1H0z" />
      </g>
    {/each}
  </svg>
</div>

<style>
  .grove {
    --sky: #a5cdd0;
    --horizon: #f4edce;
    --far: #acc6ae;
    --mid: #8bb19b;
    --pine: #628e77;
    --grass: #8da96b;
    --grass-light: #b0bf80;
    --grass-shadow: #668a57;
    --trail: #c8c493;
    --bark-dark: #6e573f;
    --bark-light: #a28255;
    --oak-dark: #3d6751;
    --oak-mid: #648e5e;
    --oak-light: #90af60;
    --oak-glints: #b3c875;
    --apple: #c55442;
    --flower: #f9e9aa;
    --blossom: #d9aa82;
    --cloud: #fcf3d9;
    --leaf-color: #d1a75b;
    position: absolute;
    inset: 0 0 auto;
    height: clamp(285px, 35vw, 395px);
    overflow: hidden;
    z-index: -1;
    pointer-events: none;
    background: linear-gradient(var(--sky), var(--horizon) 80%);
  }
  :global([data-theme='dark']) .grove {
    --sky: #132f33;
    --horizon: #485e49;
    --far: #395855;
    --mid: #304f48;
    --pine: #26463e;
    --grass: #3b5842;
    --grass-light: #4d6545;
    --grass-shadow: #284737;
    --trail: #62654a;
    --bark-dark: #352f27;
    --bark-light: #726048;
    --oak-dark: #1c3c33;
    --oak-mid: #315747;
    --oak-light: #4d7556;
    --oak-glints: #608661;
    --apple: #a95747;
    --flower: #c8bf80;
    --blossom: #978d77;
    --cloud: #8fa59a;
    --leaf-color: #e2c582;
  }
  .grove svg { display: block; position: absolute; right: 0; bottom: 0; width: clamp(710px, 100%, 1120px); height: 100%; }
  .grove::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(0deg, var(--paper), transparent 34%),
      linear-gradient(90deg, var(--paper) 4%, color-mix(in srgb, var(--paper) 93%, transparent) 42%, transparent 74%);
  }
  .sun { fill: #fff3ba; }
  .moon, .stars { display: none; }
  :global([data-theme='dark']) .sun { display: none; }
  :global([data-theme='dark']) .moon { display: initial; fill: #f3e5ad; }
  :global([data-theme='dark']) .stars { display: initial; fill: #d1cf96; }
  .clouds { fill: var(--cloud); opacity: .7; animation: glide 103s ease-in-out infinite alternate; }
  :global([data-theme='dark']) .clouds { opacity: .28; }
  .leaf { fill: var(--leaf-color); animation: fall var(--drift) steps(32, end) var(--delay) infinite; }
  @keyframes glide { from { transform: translateX(-7px); } to { transform: translateX(12px); } }
  @keyframes fall {
    0% { opacity: 0; transform: translate(0, 0); }
    14% { opacity: 1; }
    38% { transform: translate(10px, 13px); }
    63% { opacity: 1; transform: translate(17px, 26px); }
    85%, 100% { opacity: 0; transform: translate(24px, 39px); }
  }
  @media (min-width: 1121px) {
    .grove svg { mask-image: linear-gradient(to right, transparent, #000 30%); }
  }
  @media (max-width: 740px) {
    .grove { height: 300px; }
    .grove svg { width: 780px; }
    .grove::after {
      background: linear-gradient(0deg, var(--paper), transparent 74%),
        linear-gradient(90deg, var(--paper), color-mix(in srgb, var(--paper) 79%, transparent) 48%, color-mix(in srgb, var(--paper) 26%, transparent));
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .clouds { animation: none; }
    .leaf { display: none; animation: none; }
  }
</style>
