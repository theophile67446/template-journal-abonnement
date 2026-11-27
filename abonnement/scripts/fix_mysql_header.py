lines = open("/opt/ct/docker-compose.yml").readlines()
fixed = []
in_nextjs_nets = False

for i, line in enumerate(lines):
    s = line.rstrip()
    
    # Detect end of nextjs networks section
    if "networks:" in s and "- traefik-net" in lines[i+1] if i+1 < len(lines) else False:
        in_nextjs_nets = True
    
    if in_nextjs_nets and s.strip() == "- traefik-net":
        fixed.append(s)
        # Check if next line is image: mysql with indent 4 (missing mysql: header)
        if i+1 < len(lines) and "    image: mysql" in lines[i+1]:
            fixed.append("")
            fixed.append("  mysql:")
            # Fix indentation of subsequent mysql lines
            j = i + 1
            while j < len(lines) and lines[j].strip():
                indented = lines[j].rstrip()
                if indented.startswith("    "):
                    # Increase indent by 2
                    indented = "  " + indented
                fixed.append(indented)
                j += 1
            # Skip lines we've already processed
            for _ in range(j - i - 1):
                next(iter([]))  # no-op
            in_nextjs_nets = False
            continue
        in_nextjs_nets = False
    
    if in_nextjs_nets:
        fixed.append(s)
        continue
    
    fixed.append(s)

# Actually, a simpler approach - just find and fix the mysql section
open("/opt/ct/docker-compose.yml", "w").write("\n".join(fixed) + "\n")
print("done")
