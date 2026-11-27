async function main() {
  const res = await fetch("http://strapi-journal-numerique:1337/api/articles?filters[isPremium][$eq]=true&pagination[pageSize]=1");
  const json = await res.json();
  const a = json.data[0];
  
  console.log("slug:", a.slug);
  console.log("isPremium:", a.isPremium);
  console.log("body length:", (a.body||"").length);
  
  const body = a.body || "";
  const maxParagraphs = 2;
  const paraRegex = /<p[^>]*>[\s\S]*?<\/p>/gi;
  const matches = [...body.matchAll(paraRegex)];
  console.log("p complete matches:", matches.length);
  console.log("truncated:", matches.length > maxParagraphs);
  
  // Also check if the first paragraph content matches
  if (matches.length > 0) {
    console.log("first p preview:", matches[0][0].slice(0, 100));
  }
}

main().catch(console.error);
