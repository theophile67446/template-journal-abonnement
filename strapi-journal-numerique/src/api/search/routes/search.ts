export default {
  routes: [
    {
      method: "GET",
      path: "/search",
      handler: "search.find",
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
