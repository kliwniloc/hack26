import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/fraunces/soft.css';
import '@fontsource-variable/fraunces/soft-italic.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource/space-mono/latin-400.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { loadCharityCatalog } from './charity-catalog.js';
import { charityIdFromPath } from './donation.js';
import './theme.css';
import './style.css';

const target = document.getElementById('app');
const { pathname, search } = window.location;
const siteBase = import.meta.env.BASE_URL;
const route = pathname.startsWith(siteBase)
  ? `/${pathname.slice(siteBase.length).replace(/\/index\.html$/, '/')}`
  : pathname;

if (route === '/donate' || route.startsWith('/donate/')) {
  const id = charityIdFromPath(route);
  Promise.all([import('./DonationPage.svelte'), loadCharityCatalog(siteBase).catch(() => null)]).then(([{ default: DonationPage }, catalog]) => {
    const charity = catalog?.charities.find(entry => entry.id === id);
    mount(DonationPage, {
      target,
      props: { charity, causeLabel: catalog?.causes[charity?.cause], catalogUnavailable: catalog === null, params: new URLSearchParams(search) },
    });
  });
} else if (route === '/docs' || route === '/docs/') {
  import('./DocsPage.svelte').then(({ default: DocsPage }) => {
    mount(DocsPage, { target });
  });
} else if (route === '/install' || route === '/install/') {
  import('./InstallPage.svelte').then(({ default: InstallPage }) => {
    mount(InstallPage, { target });
  });
} else {
  mount(App, { target });
}
