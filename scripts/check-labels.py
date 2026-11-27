import subprocess, re
r = subprocess.run(["docker","exec","ct-custom-back-ct-1","cat","/app/.next/server/app/admin/actualite-chaude/breaking-news/page.js"], capture_output=True, text=True)
labels = re.findall(r'"label":"([^"]+)"', r.stdout)
for l in sorted(set(labels)):
    print(l)