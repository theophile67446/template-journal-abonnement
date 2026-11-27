const u = "http://strapi-journal-numerique:1337/api/articles?filters[isPremium][$eq]=true&pagination[pageSize]=1";
fetch(u).then(r=>r.json()).then(j=>{
  const a=j.data[0];
  if (!a) { console.log("No premium article found"); return; }
  console.log("isPremium:", a.isPremium);
  console.log("body type:", typeof a.body);
  const b = String(a.body||"");
  console.log("body preview (300):", b.slice(0,300));
  console.log("<p> tag count:", (b.match(/<p[^>]*>/gi)||[]).length);
  console.log("content type:", Array.isArray(a.content) ? "array len="+a.content.length : typeof a.content);
  if (Array.isArray(a.content)) console.log("content preview:", JSON.stringify(a.content.slice(0,2)));
}).catch(e=>console.error(e));
