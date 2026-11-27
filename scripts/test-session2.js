// Test: call session API without cookies
fetch("http://127.0.0.1:3000/api/auth/session").then(r=>r.json()).then(j=>{
  console.log(JSON.stringify(j));
}).catch(e=>console.error(e.message));
