export default {
  routes: [
    {
      method: "GET",
      path: "/newsletter-setting",
      handler: "newsletter-setting.find",
      config: { policies: [], middlewares: [] },
    },
    {
      method: "PUT",
      path: "/newsletter-setting",
      handler: "newsletter-setting.update",
      config: { policies: [], middlewares: [] },
    },
  ],
};
