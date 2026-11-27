const { createStrapi } = require('/app/node_modules/@strapi/strapi');
const app = createStrapi({ distDir: '/app/dist' });
app.load().then(async () => {
  const r = await app.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!r) { console.log('No public role'); process.exit(0); }
  const p = await app.db.query('plugin::users-permissions.permission').findOne({ where: { action: 'api::faq.faq.find', role: { id: r.id } } });
  console.log('FULL PERMISSION:', JSON.stringify(p, null, 2));
  process.exit(0);
}).catch(e => { console.error(e); process.exit(1); });
