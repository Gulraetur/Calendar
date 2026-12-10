import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Источники не отдают CORS-заголовки, поэтому браузер обращается к своим путям /api/*,
// а к внешним сайтам ходит прокси. На продакшене те же пути должен отдавать reverse-proxy.

/** Тематические RSS: id → хост и базовый путь на нём. */
const rssFeeds: Record<string, { target: string; base: string }> = {
  lenta: { target: 'https://lenta.ru', base: '/rss' },
  tass: { target: 'https://tass.ru', base: '/rss' },
  kommersant: { target: 'https://www.kommersant.ru', base: '/RSS' },
  rbc: { target: 'https://rssexport.rbc.ru', base: '' },
  nplus1: { target: 'https://nplus1.ru', base: '/rss' },
  intermedia: { target: 'https://www.intermedia.ru', base: '/rss' },
  kulturomania: { target: 'https://kulturomania.ru', base: '/rss' },
  tourdom: { target: 'https://www.tourdom.ru', base: '/rss' },
  zdr: { target: 'https://www.zdr.ru', base: '/rss' },
  igromania: { target: 'https://www.igromania.ru', base: '/rss' },
  stopgame: { target: 'https://stopgame.ru', base: '/rss' },
  kgportal: { target: 'https://kg-portal.ru', base: '/rss' },
  ixbtgames: { target: 'https://ixbt.games', base: '' },
  ann: { target: 'https://animenewsnetwork.com', base: '' },
};

const feedProxy = Object.fromEntries(
  Object.entries(rssFeeds).map(([id, cfg]) => [
    `/api/feeds/${id}`,
    {
      target: cfg.target,
      changeOrigin: true,
      followRedirects: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CalendarBot/1.0)' },
      rewrite: (path: string) => `${cfg.base}${path.replace(`/api/feeds/${id}`, '')}`,
    },
  ]),
);

const apiProxy = {
  ...feedProxy,
  '/api/dtf': {
    target: 'https://api.dtf.ru',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/dtf/, '/v2.1'),
  },
  '/api/ixbt': {
    target: 'https://www.ixbt.com',
    changeOrigin: true,
    followRedirects: true,
    rewrite: (path: string) => path.replace(/^\/api\/ixbt/, '/export'),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CalendarBot/1.0)' },
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
});
