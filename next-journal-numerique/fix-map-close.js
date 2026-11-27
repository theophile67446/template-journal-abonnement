const fs = require("fs");
let f = fs.readFileSync("src-pages/Contact.tsx", "utf8");

// Fix the closing of the dynamicServices map
// Current: ))}   Should be: )})} (add missing } for block body)
// But careful: the ))} appears at the end of the map, let me find it precisely

// The map starts with: .map((item: any, i: number) => { const ... return (
// It ends with: ))}
// We need to add a } before the first ) to close the block body

// Find the exact block
const startMarker = "dynamicServices?.map((item: any, i: number) => { const IconComponent";
const endMarker = "))}\n              </div>\n            </ScrollReveal>\n          </div>\n        </div>\n      </section>\n\n      {/* --- RÉSEAUX SOCIAUX";

// Replace the closing
f = f.replace(
  "                ))}\n              </div>\n            </ScrollReveal>\n          </div>\n        </div>\n      </section>\n\n      {/* --- RÉSEAUX SOCIAUX",
  "                })}</div>\n            </ScrollReveal>\n          </div>\n        </div>\n      </section>\n\n      {/* --- RÉSEAUX SOCIAUX"
);

fs.writeFileSync("src-pages/Contact.tsx", f);
console.log("FIXED");
