<svg class="workshop" viewBox="0 0 224 144" preserveAspectRatio="xMidYMin slice" shape-rendering="crispEdges" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="hut-sky" x2="0" y2="1">
      <stop stop-color="var(--sky)" />
      <stop offset="1" stop-color="var(--horizon)" />
    </linearGradient>
    <clipPath id="hut-window">
      <rect x="101" y="19" width="104" height="71" />
    </clipPath>
    <path id="hut-fir" d="M0 0h2v4h2v4h2v4h-2v2h4v4h2v4H7v2h5v5H2v5h-3v-5h-10v-5h4v-2h-2v-4h2v-4h3v-2h-1V8h2V4h2z" />
  </defs>

  <!-- Rough planks around a timber casement window. -->
  <path fill="var(--wall)" d="M0 0h224v144H0z" />
  <path fill="var(--wall-deep)" d="M0 15h224v3H0zM0 36h224v2H0zM0 57h224v3H0zM0 80h224v2H0zM0 96h224v3H0zM47 18h2v18h-2zM64 38h2v19h-2zM53 60h2v20h-2zM31 82h2v14h-2z" />
  <path fill="var(--wall-light)" d="M0 18h78v1H0zM0 38h78v1H0zM0 60h78v1H0zM0 82h78v1H0zM48 24h18v1H48zM54 26h6v1h-6zM13 69h22v1H13zM62 47h10v1H62zM49 88h20v1H49zM41 89h10v1H41z" />
  <path fill="var(--frame-shadow)" d="M94 12h119v82H94z" />
  <path fill="var(--frame-wood)" d="M95 13h115v78H95z" />
  <path fill="var(--frame-light)" d="M95 13h115v2H97v74h-2z" />
  <path fill="var(--frame-inset)" d="M99 17h108v74H99z" />

  <g clip-path="url(#hut-window)">
    <rect x="101" y="19" width="104" height="71" fill="url(#hut-sky)" />
    <path class="day" fill="#fff0b5" d="M174 25h9v2h4v3h2v8h-2v3h-4v2h-9v-2h-4v-3h-2v-8h2v-3h4z" />
    <path class="night" fill="#f5e9bd" d="M178 23h-5v2h-3v3h-2v7h2v3h3v2h8v-2h4v-2h2v-2h-7v-2h-2v-3h-1v-4h1zM96 25h1v1h-1zM122 32h1v1h-1zM143 24h1v1h-1zM197 28h1v1h-1zM152 32h1v2h2v1h-2v2h-1v-2h-2v-1h2z" />
    <path class="clouds" fill="var(--cloud)" d="M93 35h7v-2h7v-2h11v2h5v2h8v2H93zM189 39h6v-2h8v-2h9v2h6v3h-29z" />
    <path fill="var(--far-hill)" d="M83 50h7v-4h8v-5h11v4h7v4h10v5h9v-2h9v-5h8v-5h12v-4h9v3h8v4h10v5h8v2h15v41H83z" />
    <path fill="var(--hill)" d="M83 61h12v-2h11v-3h16v1h10v3h12v3h13v-2h13v-5h12v-4h13v-2h19v43H83z" />
    <g fill="var(--fir-far)">
      <use href="#hut-fir" transform="translate(92 45) scale(.62)" />
      <use href="#hut-fir" transform="translate(104 43) scale(.71)" />
      <use href="#hut-fir" transform="translate(115 50) scale(.54)" />
      <use href="#hut-fir" transform="translate(155 48) scale(.6)" />
      <use href="#hut-fir" transform="translate(167 47) scale(.65)" />
      <use href="#hut-fir" transform="translate(182 43) scale(.76)" />
    </g>
    <path fill="var(--meadow)" d="M83 69h11v-2h14v-2h22v2h14v2h17v-2h14v-2h20v1h19v27H83z" />
    <path fill="var(--bank)" d="M145 66h15v2h-7v2h-12v2h-4v2h11v2h15v2h7v3h-7v3h-12v3h-5v4h-29v-3h7v-3h12v-3h9v-2h-7v-2h-10v-2h-5v-4h8v-2h9v-2h5z" />
    <path fill="var(--river)" d="M147 67h9v1h-9v2h-11v2h-7v3h10v2h16v2h7v3h-10v2h-11v3h-9v4h-12v-2h6v-3h12v-3h10v-2h3v-1h-8v-2h-12v-2h-7v-3h4v-2h9v-2h10z" />
    <path class="water-light" fill="var(--ripple)" d="M134 73h5v1h-5zM147 79h6v1h-6zM137 85h6v1h-6zM127 88h4v1h-4z" />
    <g fill="var(--fir-near)">
      <use href="#hut-fir" transform="translate(91 55) scale(.95)" />
      <use href="#hut-fir" transform="translate(199 46) scale(1.11)" />
      <use href="#hut-fir" transform="translate(210 49) scale(1.24)" />
      <use href="#hut-fir" transform="translate(181 59) scale(.66)" />
    </g>
    <path fill="var(--grass-light)" d="M99 84h6v1h-6zM110 79h8v1h-8zM188 82h5v1h-5zM170 87h8v1h-8z" />
  </g>

  <!-- Two hinged sashes, each with a tall pane and a small upper light. -->
  <path fill="var(--frame-inset)" d="M151 19h5v70h-5zM101 44h104v3H101z" />
  <path fill="var(--frame-light)" d="M151 19h1v70h-1zM101 44h50v1h-50zM156 44h49v1h-49z" />
  <path fill="var(--frame-shadow)" d="M100 27h2v5h-2zM100 77h2v5h-2zM204 27h2v5h-2zM204 77h2v5h-2zM150 62h6v4h-6zM156 63h4v2h-4z" />
  <path fill="#c29a60" d="M151 62h4v2h-4zM155 63h4v1h-4z" />
  <path fill="var(--frame-shadow)" d="M91 92h123v3h-3v2H94v-2h-3z" />
  <path fill="var(--frame-wood)" d="M90 89h125v4H90z" />
  <path fill="var(--frame-light)" d="M92 89h121v1H92z" />

  <!-- A writing desk with a letter, an envelope, a pencil, and a warm cup. -->
  <path fill="var(--desk)" d="M39 109h9v-4h11v-5h165v44H39z" />
  <path fill="var(--desk-light)" d="M59 100h165v2H59zM48 105h71v1H48zM64 129h42v1H64zM88 134h26v1H88zM193 122h31v1h-31zM206 117h12v1h-12z" />
  <path fill="var(--desk-shadow)" d="M39 137h185v7H39zM116 107h27v1h-27zM199 128h14v1h-14zM152 133h46v1h-46z" />
  <path fill="var(--paper-shadow)" d="M125 107h44v3h5v4h-4v4h-5v3h-36v-2h-9v-4h3v-4h2zM140 118h37v3h-2v4h-3v3h-38v-2h-3v-4h6v-2h3z" />
  <path fill="#dec698" d="M125 105h43v2h5v4h-4v4h-5v3h-39v-2h-6v-3h3v-4h3z" />
  <path fill="#f3dfb3" d="M141 113h38v2h-3v3h-2v4h-3v3h-40v-2h3v-4h3v-3h4z" />
  <path fill="var(--ink-line)" d="M145 115h15v1h-15zM143 117h24v1h-24zM141 120h23v1h-23zM139 122h11v1h-11z" />
  <path fill="#9a784e" d="M122 106h29v1h-29zM153 106h2v1h-2z" />
  <path fill="#593f2d" d="M179 126h3v-2h3v-2h3v-2h3v-2h4v2h-3v2h-3v2h-3v2h-3v2h-6v-1h2z" />
  <path fill="#e9ba65" d="M182 125h3v-2h3v-2h3v-2h3v1h-2v2h-3v2h-3v2h-4z" />
  <path fill="var(--desk-shadow)" d="M185 109h23v2h-4v1h-17v-1h-2z" />
  <path fill="var(--cup)" d="M190 99h13v2h4v1h2v4h-2v1h-4v2h-2v1h-9v-2h-2zM203 103v2h3v-2z" fill-rule="evenodd" />
  <path fill="var(--cup-light)" d="M191 99h11v1h-11zM191 102h2v6h-1v-2h-1z" />
  <path fill="#644631" d="M193 100h8v1h-8z" />
  <path class="steam" fill="var(--steam)" d="M197 96h2v-2h-1v-2h-3v-2h1v-3h-1v2h-2v2h1v2h3z" />
</svg>

<style>
  .workshop {
    display: block;
    width: 100%;
    height: 100%;
    --wall: #996f50;
    --wall-deep: #775139;
    --wall-light: #af8460;
    --frame-shadow: #563d2f;
    --frame-wood: #a77e58;
    --frame-inset: #825d44;
    --frame-light: #d4a979;
    --sky: #acd1ce;
    --horizon: #ece2b9;
    --cloud: #f6eed3;
    --far-hill: #a9c5af;
    --hill: #83a893;
    --fir-far: #638e78;
    --meadow: #91ad72;
    --bank: #77905e;
    --river: #87bcb4;
    --ripple: #dcf2dc;
    --fir-near: #496f54;
    --grass-light: #b8c78a;
    --desk: #a87c53;
    --desk-light: #c49661;
    --desk-shadow: #81583e;
    --paper-shadow: #785740;
    --ink-line: #9a866b;
    --cup: #769d82;
    --cup-light: #b5c3a1;
    --steam: #e9e0c4;
  }
  :global([data-theme='dark']) .workshop {
    --wall: #574638;
    --wall-deep: #463629;
    --wall-light: #675443;
    --frame-shadow: #382f27;
    --frame-wood: #715c48;
    --frame-inset: #594735;
    --frame-light: #9c7a59;
    --sky: #16313a;
    --horizon: #506d61;
    --cloud: #6c8581;
    --far-hill: #3e5f5c;
    --hill: #34574f;
    --fir-far: #2d4e46;
    --meadow: #4b6a56;
    --bank: #3b5846;
    --river: #558784;
    --ripple: #c1dfcc;
    --fir-near: #233f37;
    --grass-light: #75916d;
    --desk: #7d5d43;
    --desk-light: #9c734e;
    --desk-shadow: #604733;
    --paper-shadow: #553b2a;
    --ink-line: #8e745a;
    --cup: #608873;
    --cup-light: #96af91;
    --steam: #e6d4b6;
  }
  .night { display: none; }
  :global([data-theme='dark']) .night { display: initial; }
  :global([data-theme='dark']) .day { display: none; }
  .clouds { opacity: .75; animation: drift 105s ease-in-out infinite alternate; }
  .water-light { opacity: .6; animation: shimmer 8s steps(4) infinite alternate; }
  .steam { opacity: .42; animation: rise 6s steps(8) infinite; }
  @keyframes drift { from { transform: translateX(-4px); } to { transform: translateX(8px); } }
  @keyframes shimmer { from { opacity: .35; } to { opacity: .83; } }
  @keyframes rise { 0% { opacity: 0; transform: translateY(2px); } 35% { opacity: .52; } 100% { opacity: 0; transform: translateY(-5px); } }
  @media (prefers-reduced-motion: reduce) { .clouds, .water-light, .steam { animation: none; } }
</style>
