const token = process.env.STRAPI_API_TOKEN || "";
const id = "a76lhav21qq79ux5z2vnluc6";
const url = `http://strapi-abonnement-numerique:1337/api/subscriptions?filters[subscriberId][$eq]=${id}&pagination[limit]=5`;
const res = await fetch(url, {
  headers: token ? { Authorization: `Bearer ${token}` } : {},
});
console.log(res.status, await res.text());
