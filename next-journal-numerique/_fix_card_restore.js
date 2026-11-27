const fs = require('fs');
const f = 'c:/app/cameroun tribune/ct/next-journal-numerique/components/ArticleCard.tsx';
const raw = fs.readFileSync(f);
const bom = (raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF) ? '\uFEFF' : '';
let c = bom ? raw.slice(3).toString('utf8') : raw.toString('utf8');

// Normalize to LF for clean processing
c = c.replace(/\r\n/g, '\n');

// Fix the corrupt line 57:
// Current: `...style={{ c              {article.isPremium && (`
// Should be two separate lines:
//   line 1: `              <span className="text-[10px] font-bold tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>`
//   line 2: `              {article.isPremium && (`

const broken = '              <span className="text-[10px] font-bold tracking-wider" style={{ c              {article.isPremium && (';
const restored = '              <span className="text-[10px] font-bold tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>\n              {article.isPremium && (';

if (c.includes(broken)) {
  c = c.replace(broken, restored);
  console.log('Line 57 restored');
} else {
  // Try with olor already present
  const broken2 = '              <span className="text-[10px] font-bold tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>              {article.isPremium && (';
  const restored2 = '              <span className="text-[10px] font-bold tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>\n              {article.isPremium && (';
  if (c.includes(broken2)) {
    c = c.replace(broken2, restored2);
    console.log('Line 57 restored (variant 2)');
  } else {
    // Show what line 57 actually contains
    const lines = c.split('\n');
    console.log('Line 57:', JSON.stringify(lines[56]));
    console.log('Line 58:', JSON.stringify(lines[57]));
  }
}

// Restore CRLF and save
c = c.replace(/\n/g, '\r\n');
fs.writeFileSync(f, bom + c);
console.log('Saved');
