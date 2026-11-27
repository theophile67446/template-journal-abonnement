lines = open("/opt/ct/docker-compose.yml").readlines()
fixed = []
for i, line in enumerate(lines):
    fixed.append(line.rstrip())
    if line.strip() == "NEXT_PUBLIC_USE_IMAGE_READER: false":
        if i + 1 < len(lines) and "image: mysql" in lines[i + 1]:
            fixed.append("    networks:")
            fixed.append("      - journal-numerique-net")
            fixed.append("      - traefik-net")
            fixed.append("")

open("/opt/ct/docker-compose.yml", "w").write("\n".join(fixed) + "\n")
print("fixed")
