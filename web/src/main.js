import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/fraunces/soft.css';
import '@fontsource-variable/fraunces/soft-italic.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource/space-mono/latin-400.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { charities } from './charities.js';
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
  const charity = charities.find(entry => entry.id === id);
  import('./DonationPage.svelte').then(({ default: DonationPage }) => {
    mount(DonationPage, { target, props: { charity, params: new URLSearchParams(search) } });
  });
} else {
  mount(App, { target });
}
