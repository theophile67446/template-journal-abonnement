with open("/opt/ct/docker-compose.yml", "r") as f:
    lines = [l.rstrip() for l in f.readlines()]

r2_block = [
    "      R2_ENDPOINT: ${R2_ENDPOINT}",
    "      R2_ACCESS_KEY_ID: ${R2_ACCESS_KEY_ID}",
    "      R2_SECRET_ACCESS_KEY: ${R2_SECRET_ACCESS_KEY}",
    "      R2_BUCKET_NAME: ${R2_BUCKET}",
    "      NEXT_PUBLIC_R2_PUBLIC_URL: ${R2_PUBLIC_URL}",
    "      NEXT_PUBLIC_USE_IMAGE_READER: true",
]

new_lines = []
in_nextjs_env = False
inserted = False

for line in lines:
    indent = len(line) - len(line.lstrip())
    stripped = line.strip()
    
    if stripped == "nextjs:":
        in_nextjs_env = True
    elif in_nextjs_env and indent < 4 and stripped:
        if not inserted:
            for r2_line in r2_block:
                new_lines.append(r2_line)
            inserted = True
        in_nextjs_env = False
    
    new_lines.append(line)
    
    if in_nextjs_env and "READER_ACCESS_CACHE_TTL_MS" in stripped and not inserted:
        for r2_line in r2_block:
            new_lines.append(r2_line)
        inserted = True

result = "\n".join(new_lines)

with open("/opt/ct/docker-compose.yml", "w") as f:
    f.write(result)

print("OK - R2 vars inserted in nextjs service")
