export default {
  routes: [
    {
      method: "POST",
      path: "/whatsapp/test",
      handler: "whatsapp-test.test",
      config: {
        policies: ["admin::isAuthenticatedAdmin"],
      },
    },
  ],
};
