export default {
  routes: [
    {
      method: 'POST',
      path: '/ct-auth/login',
      handler: 'ct-auth.login',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
