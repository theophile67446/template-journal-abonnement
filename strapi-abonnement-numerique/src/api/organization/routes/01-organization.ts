export default {
  routes: [
    {
      method: 'POST',
      path: '/organizations/migrate-companies',
      handler: 'organization.migrateFromCompanies',
      config: { auth: false },
    },
  ],
};
