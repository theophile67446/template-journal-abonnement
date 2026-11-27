const res = await fetch("http://127.0.0.1:3000/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "jp.kamga@gmail.com",
    password: "User123!",
    accountType: "subscriber",
  }),
});
const text = await res.text();
console.log(res.status, text);
