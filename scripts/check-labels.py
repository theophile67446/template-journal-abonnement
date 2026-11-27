import subprocess, re
r = subprocess.run(["docker","exec","ct-react-dashboard-journal-numerique-1","cat","/app/.next/server/app/admin/actualite-chaude/breaking-news/page.js"], capture_output=True, text=True)
labels = re.findall(r'"label":"([^"]+)"', r.stdout)
for l in sorted(set(labels)):
    print(l)