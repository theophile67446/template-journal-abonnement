const fs = require('fs');
const f = 'c:/app/cameroun tribune/ct/next-journal-numerique/src-pages/Article.tsx';
const raw = fs.readFileSync(f);

// Detect BOM
let bom = '';
let content;
if (raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF) {
  bom = '\uFEFF';
  content = raw.slice(3).toString('utf8');
} else {
  content = raw.toString('utf8');
}

const nl = content.includes('\r\n') ? '\r\n' : '\n';

// ── Fix 1: paywall condition — also trigger when bodyHtml present ──
const oldPaywall = 'isLocked && showPaywall && lockedContent.length > 0 && (';
const newPaywall = 'isLocked && showPaywall && (lockedContent.length > 0 || !!article.bodyHtml) && (';

if (content.includes(oldPaywall)) {
  content = content.replace(oldPaywall, newPaywall);
  console.log('Fix 1 (paywall condition): done');
} else {
  console.log('Fix 1: pattern not found');
}

// ── Fix 2: add dangerouslySetInnerHTML rendering after the plain-text "rest" block ──
// Find the closing of `{!isLocked && article.content.slice(freeParaCount).map(...`
// The block ends with `                  ))}` followed by a blank line then `{isSubscribed`
// We'll insert the HTML rendering block between those two.

const OLD_SLICE_END = '                  ))}' + nl +
                      nl +
                      '                  {isSubscribed && article.isPremium && (';

const NEW_SLICE_END = '                  ))}' + nl +
nl +
'                  {/* HTML body rendering — used when CKEditor body is present and plain-text content array is empty */' + nl +
'                  article.bodyHtml && article.content.length === 0 && !isLocked && (' + nl +
'                    <div' + nl +
'                      className={`font-serif leading-[1.75] [&_p]:mb-7 [&_p]:leading-\\[1.75\\] [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mb-4 [&_h2]:mt-8 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mb-3 [&_h3]:mt-6 [&_strong]:font-bold [&_em]:italic [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-6 [&_li]:mb-2 [&_blockquote]:border-l-4 [&_blockquote]:border-\\[\\#0A8A43\\] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-6 [&_a]:text-\\[\\#0A8A43\\] [&_a]:underline ${' + nl +
'                        readingTheme === "dark" ? "text-gray-300" :' + nl +
'                        readingTheme === "sepia" ? "text-[#5F4B32]" : "text-[#1D2939]"' + nl +
'                      }`}' + nl +
'                      dangerouslySetInnerHTML={{ __html: article.bodyHtml }}' + nl +
'                    />' + nl +
'                  )}' + nl +
nl +
'                  {isSubscribed && article.isPremium && (';

if (content.includes(OLD_SLICE_END)) {
  content = content.replace(OLD_SLICE_END, NEW_SLICE_END);
  console.log('Fix 2 (bodyHtml rendering): done');
} else {
  // Try LF
  const oldLF = OLD_SLICE_END.replace(/\r\n/g, '\n');
  const newLF = NEW_SLICE_END.replace(/\r\n/g, '\n');
  if (content.includes(oldLF)) {
    content = content.replace(oldLF, newLF);
    console.log('Fix 2 (LF): done');
  } else {
    console.log('Fix 2: pattern not found, showing context:');
    const idx = content.indexOf('!isLocked && article.content.slice(freeParaCount)');
    if (idx >= 0) {
      const snippet = content.substring(idx + 200, idx + 500);
      console.log(JSON.stringify(snippet));
    }
  }
}

fs.writeFileSync(f, bom + content);
console.log('Done');
