lines = open("/opt/ct/docker-compose.yml").readlines()
clean = []
seen_r2 = {}

for l in lines:
    s = l.strip()
    # Detect R2/NEXT_PUBLIC_R2 vars with empty values (from failed earlier attempts)
    is_empty_r2 = False
    for prefix in ["R2_ENDPOINT:", "R2_ACCESS_KEY_ID:", "R2_SECRET_ACCESS_KEY:", "R2_BUCKET_NAME:", "NEXT_PUBLIC_R2_PUBLIC_URL:", "NEXT_PUBLIC_USE_IMAGE_READER:"]:
        if s.startswith(prefix):
            val = s[len(prefix):].strip()
            if not val or val == "":
                # Check if we already saw this var with a value
                if prefix in seen_r2:
                    is_empty_r2 = True
                    break
            else:
                seen_r2[prefix] = True
            break
    
    if not is_empty_r2:
        clean.append(l.rstrip())

open("/opt/ct/docker-compose.yml", "w").write("\n".join(clean) + "\n")
print("cleaned duplicates")
