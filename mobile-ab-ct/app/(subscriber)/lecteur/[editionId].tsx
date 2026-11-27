import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Speech from "expo-speech";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/contexts/app-context";
import { STRAPI_API_TOKEN } from "@/lib/config";
import { ensureEditionAudio, fetchEditionAudio, fetchEditionPdfUrl, fetchEditionToc, fetchServerProgress, syncProgressToServer } from "@/lib/api";
import { Audio } from "expo-av";
import { buildSearchExcerpt, scorePageMatch } from "@/lib/edition-search-scoring";
import type { EditionAudioResponse, EditionAudioSegment, EditionToc } from "@/lib/types";

function pdfDownloadErrorMessage(status: number): string | null {
  if (status === 401) return "SESSION_EXPIRED";
  if (status === 403) return "Cette édition n'est pas incluse dans votre abonnement.";
  if (status === 404) return "Édition ou PDF introuvable.";
  if (status === 410) return "Cette édition a été retirée.";
  if (status >= 400) return `Lecture impossible (${status}).`;
  return null;
}

/* ================================================================== */
/*  THEME SYSTEM — responsive to reading theme (matches web reader)   */
/* ================================================================== */
const THEMES = {
  light: {
    headerBg: "rgba(255,255,255,0.94)",
    footerBg: "rgba(255,255,255,0.94)",
    viewerBg: "#f8f9fa",
    border: "#e2e8f0",
    borderLight: "rgba(226,232,240,0.6)",
    textPrimary: "#0f172a",
    textSecondary: "#475569",
    textMuted: "#94a3b8",
    accent: "#d8b15b",
    ctGreen: "#1b4332",
    emerald: "#10b981",
    danger: "#ef4444",
    surface: "#ffffff",
    surfaceMuted: "rgba(0,0,0,0.04)",
    surfaceHover: "rgba(0,0,0,0.06)",
    statusBar: "dark-content" as const,
  },
  sepia: {
    headerBg: "rgba(244,236,216,0.94)",
    footerBg: "rgba(244,236,216,0.94)",
    viewerBg: "#f4ecd8",
    border: "#e2d6b5",
    borderLight: "rgba(226,214,181,0.6)",
    textPrimary: "#3d3122",
    textSecondary: "#5d4e37",
    textMuted: "#8a7a62",
    accent: "#b8963e",
    ctGreen: "#5d4e37",
    emerald: "#059669",
    danger: "#dc2626",
    surface: "#fffaf0",
    surfaceMuted: "rgba(93,78,55,0.06)",
    surfaceHover: "rgba(93,78,55,0.10)",
    statusBar: "dark-content" as const,
  },
  dark: {
    headerBg: "rgba(15,23,42,0.94)",
    footerBg: "rgba(15,23,42,0.94)",
    viewerBg: "#060a11",
    border: "rgba(51,65,85,0.6)",
    borderLight: "rgba(51,65,85,0.4)",
    textPrimary: "#f1f5f9",
    textSecondary: "#cbd5e1",
    textMuted: "#64748b",
    accent: "#d8b15b",
    ctGreen: "#10b981",
    emerald: "#10b981",
    danger: "#ef4444",
    surface: "#0f172a",
    surfaceMuted: "rgba(255,255,255,0.06)",
    surfaceHover: "rgba(255,255,255,0.10)",
    statusBar: "light-content" as const,
  },
};
type ThemeColors = typeof THEMES.dark;

/* ================================================================== */
/*  TYPES                                                              */
/* ================================================================== */
type TtsState = "idle" | "loading" | "playing" | "paused";
type ReadingTheme = "light" | "sepia" | "dark";
type ReadingMode = "continuous" | "single";
type TtsStyle = "posee" | "naturelle" | "dynamique";

type SpeechVoice = { identifier: string; name: string; language: string; quality?: string };

const TTS_STYLES: Record<TtsStyle, { label: string; rate: number; pitch: number; pauseMs: number; desc: string }> = {
  posee: { label: "Posée", rate: 0.88, pitch: 0.95, pauseMs: 420, desc: "Calme et claire" },
  naturelle: { label: "Naturelle", rate: 1.0, pitch: 1.0, pauseMs: 280, desc: "Rythme courant" },
  dynamique: { label: "Dynamique", rate: 1.15, pitch: 1.05, pauseMs: 150, desc: "Lecture rapide" },
};

const MODE_OPTIONS: { key: ReadingMode; label: string; icon: string; desc: string }[] = [
  { key: "continuous", label: "Continu", icon: "reader-outline", desc: "Défilement" },
  { key: "single", label: "Page", icon: "document-outline", desc: "Une par une" },
];

type SearchResult = { pageNumber: number; snippet: string; score?: number };

/* ================================================================== */
/*  HELPERS                                                            */
/* ================================================================== */

function normalizeSearch(v: string) {
  return v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function buildSnippet(text: string, query: string, maxLen = 160): string {
  const norm = normalizeSearch(text);
  const nq = normalizeSearch(query);
  const idx = norm.indexOf(nq);
  if (idx === -1) return text.slice(0, maxLen);
  const start = Math.max(0, idx - 40);
  const end = Math.min(text.length, idx + nq.length + 80);
  let s = text.slice(start, end).trim();
  if (start > 0) s = `...${s}`;
  if (end < text.length) s = `${s}...`;
  return s;
}

/** Split text into sentence-level chunks for natural TTS reading */
function chunkTextForTTS(text: string, maxLen = 200): string[] {
  const cleaned = text.replace(/\n{2,}/g, "\n").replace(/[ \t]+/g, " ").trim();
  const rawSentences = cleaned.split(/(?<=[.!?…])\s+|(?<=[:;])\s+|\n/);
  const chunks: string[] = [];
  let current = "";
  for (const raw of rawSentences) {
    const s = raw.trim();
    if (!s) continue;
    if (current.length + s.length + 1 > maxLen && current) {
      chunks.push(current.trim());
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

/* ================================================================== */
/*  HTML BUILDER — PDF.js viewer inside WebView                        */
/* ================================================================== */

function buildPdfHtml(watermark: string, theme: ReadingTheme) {
  const bg = theme === "dark" ? "#0b0f14" : theme === "sepia" ? "#f4ecd8" : "#111827";
  const filter =
    theme === "dark"
      ? "filter:invert(1) hue-rotate(180deg) contrast(0.95);"
      : theme === "sepia"
        ? "filter:sepia(0.4) saturate(0.9) contrast(0.95);"
        : "";
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=5,user-scalable=yes"/>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;background:${bg};-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#viewer{width:100%;height:100%;overflow-y:auto;overflow-x:hidden;display:block;padding:8px 0;-webkit-overflow-scrolling:touch}
.page-wrap{margin:4px auto;position:relative;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,0.5);overflow:hidden}
.page-wrap canvas{display:block;${filter}}
#loading{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#9ca3af;font-family:system-ui;font-size:14px;text-align:center}
#loading .spinner{width:32px;height:32px;border:3px solid #374151;border-top-color:#d8b15b;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 12px}
@keyframes spin{to{transform:rotate(360deg)}}
.wm-grid{position:absolute;inset:-50%;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px 24px;transform:rotate(-30deg);pointer-events:none;z-index:2}
.wm-grid span{white-space:nowrap;font-size:12px;color:rgba(0,0,0,0.06);font-family:system-ui;font-weight:bold;letter-spacing:1px}

/* Reading mode: Single page */
body.mode-single { overflow: hidden; }
body.mode-single #viewer { overflow: hidden; padding: 0; display: flex; align-items: center; justify-content: center; }
body.mode-single .page-wrap { display: none; margin: auto; }
body.mode-single .page-wrap.active { display: block; }

</style>
</head>
<body>
<div id="loading"><div class="spinner"></div>En attente du PDF...</div>
<div id="viewer"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"><\/script>
<script>
/* ── Global error handlers — prevent silent crashes ── */
window.onerror=function(msg,src,line,col,err){
  try{send({type:'error',message:'JS Error: '+(msg||'unknown')+' at L'+line});}catch(e){}
  return true;
};
window.onunhandledrejection=function(e){
  try{var m=e&&e.reason?e.reason.message||String(e.reason):'Promise rejected';send({type:'error',message:'Unhandled: '+m});}catch(ex){}
};

var pdfjsLib=window['pdfjs-dist/build/pdf'];
if(!pdfjsLib){
  try{document.getElementById('loading').innerHTML='<div style="color:#ef4444">PDF.js non chargé. Vérifiez votre connexion.</div>';}catch(e){}
  try{window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'PDF.js library failed to load (CDN unreachable)'}));}catch(e){}
}
var workerUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
try{
  var workerBlob = new Blob(["importScripts('" + workerUrl + "');"], { type: 'text/javascript' });
  if(pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(workerBlob);
}catch(wErr){
  if(pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
}

var watermark='${watermark.replace(/'/g, "\\'")}';
var currentPage=1, totalPages=0, pdfDoc=null, zoomLevel=100, pageCanvases=[], pageTexts=[];
var viewer=document.getElementById('viewer');
var loadingEl=document.getElementById('loading');

function send(obj){try{window.ReactNativeWebView.postMessage(JSON.stringify(obj))}catch(e){console.error('send failed:',e)}}
send({type:'ready'});

/* ── Copy / screenshot protection ── */
document.addEventListener('contextmenu',function(e){e.preventDefault();return false;},false);
document.addEventListener('copy',function(e){e.preventDefault();return false;},false);
document.addEventListener('cut',function(e){e.preventDefault();return false;},false);
document.addEventListener('selectstart',function(e){e.preventDefault();return false;},false);
document.addEventListener('dragstart',function(e){e.preventDefault();return false;},false);

/* ── Text extraction ── */
function extractPageText(pg){
  return pg.getTextContent().then(function(tc){
    var lines=[], cur='', curY=null;
    tc.items.forEach(function(item){
      var v=(item.str||'').replace(/\\s+/g,' ').trim();
      if(!v) return;
      var ny=item.transform?item.transform[5]:null;
      var lb=cur.length>0&&((typeof ny==='number'&&typeof curY==='number'&&Math.abs(ny-curY)>4)||item.hasEOL);
      if(lb){lines.push(cur.trim());cur=v;}else{cur=cur?cur+' '+v:v;}
      curY=typeof ny==='number'?ny:curY;
      if(item.hasEOL&&cur){lines.push(cur.trim());cur='';curY=null;}
    });
    if(cur)lines.push(cur.trim());
    var paragraphs=[], p='';
    lines.forEach(function(l){
      var t=l.trim();if(!t)return;
      p=p?p+' '+t:t;
      if(/[.!?;:]$/.test(t)||p.length>=420){paragraphs.push(p);p='';}
    });
    if(p)paragraphs.push(p);
    var safe=paragraphs.length>0?paragraphs:lines.filter(Boolean);
    return{text:safe.join('\\n\\n'),paragraphs:safe};
  });
}

/* ── Full-text search ── */
window.searchText=function(query){
  if(!pdfDoc||!query){send({type:'searchResults',results:[]});return;}
  var norm=query.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').trim();
  var results=[];
  var chain=Promise.resolve();
  for(var i=0;i<totalPages;i++){
    (function(idx){
      chain=chain.then(function(){
        if(pageTexts[idx]){
          var t=pageTexts[idx].text||'';
          var tn=t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
          if(tn.indexOf(norm)!==-1){
            var si=Math.max(0,tn.indexOf(norm)-40);
            var ei=Math.min(t.length,tn.indexOf(norm)+norm.length+80);
            var sn=t.slice(si,ei).trim();
            if(si>0)sn='...'+sn;if(ei<t.length)sn=sn+'...';
            results.push({pageNumber:idx+1,snippet:sn});
          }
          return;
        }
        return pdfDoc.getPage(idx+1).then(function(pg){
          return extractPageText(pg).then(function(r){
            pageTexts[idx]=r;
            var tn=r.text.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
            if(tn.indexOf(norm)!==-1){
              var si=Math.max(0,tn.indexOf(norm)-40);
              var ei=Math.min(r.text.length,tn.indexOf(norm)+norm.length+80);
              var sn=r.text.slice(si,ei).trim();
              if(si>0)sn='...'+sn;if(ei<r.text.length)sn=sn+'...';
              results.push({pageNumber:idx+1,snippet:sn});
            }
          });
        });
      });
    })(i);
  }
  chain.then(function(){send({type:'searchResults',results:results});}).catch(function(e){
    console.error('[WV] searchText chain error:',e);
    send({type:'searchResults',results:results});
  });
};

/* ── Extract text for a given page (for TTS) ── */
window.extractTextForPage=function(pageNum){
  if(!pdfDoc){send({type:'pageText',pageNumber:pageNum,text:'',paragraphs:[]});return;}
  if(pageTexts[pageNum-1]){
    var c=pageTexts[pageNum-1];
    send({type:'pageText',pageNumber:pageNum,text:c.text,paragraphs:c.paragraphs});
    return;
  }
  pdfDoc.getPage(pageNum).then(function(pg){
    extractPageText(pg).then(function(r){
      pageTexts[pageNum-1]=r;
      send({type:'pageText',pageNumber:pageNum,text:r.text,paragraphs:r.paragraphs});
    });
  }).catch(function(){
    send({type:'pageText',pageNumber:pageNum,text:'',paragraphs:[]});
  });
};

/* Load PDF from a local file:// URL (preferred — no memory issues) */
window.loadPdfFromUrl=function(fileUrl){
  if(!pdfjsLib){send({type:'error',message:'PDF.js not loaded'});return;}
  try{
  console.log('[WV-PDF] loadPdfFromUrl: ' + fileUrl);
  loadingEl.innerHTML='<div class="spinner"></div>Chargement du PDF...';

  // If it's a secure .ctb file, we need to strip the CT-SECURE:: header
  if (fileUrl.toLowerCase().endsWith('.ctb')) {
    console.log('[WV-PDF] Secure CTB detected, using XHR binary loader');
    var xhr = new XMLHttpRequest();
    xhr.open('GET', fileUrl, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = function() {
      if (xhr.status === 200 || xhr.status === 0) {
        var buffer = xhr.response;
        var uint8 = new Uint8Array(buffer);
        
        // Detection Logic
        var header11 = String.fromCharCode.apply(null, uint8.subarray(0, 11));
        var header5 = String.fromCharCode.apply(null, uint8.subarray(0, 5));
        
        var dataToLoad = buffer;
        
        if (header11 === 'CT-SECURE::') {
          console.log('[WV-PDF] Legacy Base64-secured file detected, decoding...');
          var b64Text = '';
          // Chunked conversion to avoid stack overflow on massive strings
          for (var i = 11; i < uint8.length; i += 8192) {
            b64Text += String.fromCharCode.apply(null, uint8.subarray(i, i + 8192));
          }
          var raw = atob(b64Text);
          var arr = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
          dataToLoad = arr.buffer;
        } else if (header5 === '%PDF-') {
          console.log('[WV-PDF] Raw Binary PDF detected');
          dataToLoad = buffer;
        } else {
          // Check for raw binary with prefix (future optimization)
          var headerString = String.fromCharCode.apply(null, uint8.subarray(0, 32));
          if (headerString.indexOf('CT-SECURE::') === 0 && headerString.indexOf('%PDF') !== -1) {
             console.log('[WV-PDF] Binary PDF with prefix detected');
             dataToLoad = buffer.slice(11);
          } else {
             console.warn('[WV-PDF] Unknown file structure, trying direct load...');
          }
        }
        
        pdfjsLib.getDocument({data: dataToLoad}).promise.then(function(doc){
          pdfDoc=doc;
          totalPages=doc.numPages;
          pageTexts=new Array(totalPages);
          send({type:'loaded',numPages:totalPages});
          loadingEl.style.display='none';
          renderAllPages().then(function(){
            var sp=window._startPage||1;
            if(sp>1)goToPage(sp);
          });
        }).catch(function(e){
          send({type:'error',message:'PDF.js error: '+(e.message||'Reader crash')});
        });
      } else {
        send({type:'error',message:'XHR failed with status: ' + xhr.status});
      }
    };
    xhr.onerror = function() { send({type:'error',message:'XHR network error'}); };
    xhr.ontimeout = function() { send({type:'urlLoadFailed',message:'XHR timeout (30s)'}); };
    xhr.timeout = 30000;
    xhr.send();
    return;
  }

  pdfjsLib.getDocument({url:fileUrl}).promise.then(function(doc){
    pdfDoc=doc;
    totalPages=doc.numPages;
    pageTexts=new Array(totalPages);
    console.log('[WV-PDF] PDF loaded from URL: '+totalPages+' pages');
    send({type:'loaded',numPages:totalPages});
    loadingEl.style.display='none';
    renderAllPages().then(function(){
      var sp=window._startPage||1;
      if(sp>1)goToPage(sp);
    });
  }).catch(function(e){
    console.error('[WV-PDF] loadPdfFromUrl error: '+e.message);
    send({type:'urlLoadFailed',message:e.message||'URL load failed'});
  });
  }catch(critErr){
    console.error('[WV-PDF] loadPdfFromUrl critical: '+critErr.message);
    send({type:'urlLoadFailed',message:'Critical: '+(critErr.message||'unknown')});
  }
};

/* Load PDF from injected ArrayBuffer (fallback) */
window.loadPdfFromData=function(){
  try{
  if(!pdfjsLib){send({type:'error',message:'PDF.js not loaded'});return;}
  if(!window._pdfData){send({type:'error',message:'No PDF data received'});return;}
  var byteLength=window._pdfData.byteLength||0;
  console.log('[WV-PDF] loadPdfFromData called, buffer size: '+byteLength);
  if(byteLength<100){send({type:'error',message:'PDF data too small ('+byteLength+' bytes)'});return;}
  var header=new Uint8Array(window._pdfData,0,Math.min(5,byteLength));
  var magic=String.fromCharCode.apply(null,header);
  console.log('[WV-PDF] File magic: ' + JSON.stringify(magic));
  if(magic.indexOf('%PDF')!==0){
    send({type:'error',message:'Not a PDF: header="'+magic+'". Downloaded file may be an error page.'});
    return;
  }
  loadingEl.innerHTML='<div class="spinner"></div>Rendu du PDF...';
  pdfjsLib.getDocument({data:window._pdfData}).promise.then(function(doc){
    pdfDoc=doc;
    totalPages=doc.numPages;
    pageTexts=new Array(totalPages);
    console.log('[WV-PDF] PDF loaded from data: '+totalPages+' pages');
    send({type:'loaded',numPages:totalPages});
    loadingEl.style.display='none';
    renderAllPages().then(function(){
      var sp=window._startPage||1;
      if(sp>1)goToPage(sp);
    });
  }).catch(function(e){
    console.error('[WV-PDF] getDocument(data) error: '+e.message);
    send({type:'error',message:'PDF.js error: '+(e.message||'Erreur lecture PDF')});
  });
  }catch(critErr){
    console.error('[WV-PDF] loadPdfFromData critical: '+critErr.message);
    send({type:'error',message:'Critical: '+(critErr.message||'unknown')});
  }
};

function renderAllPages(){
  try{
  viewer.innerHTML='';
  pageCanvases=[];
  var vw=window.innerWidth;
  var chain=Promise.resolve();
  for(var i=1;i<=totalPages;i++){
    (function(pageNum){
      chain=chain.then(function(){
        return pdfDoc.getPage(pageNum).then(function(pg){
          var baseVp=pg.getViewport({scale:1});
          var scale=(vw-16)/baseVp.width*(zoomLevel/100);
          var vp=pg.getViewport({scale:scale});
          var wrap=document.createElement('div');
          wrap.className='page-wrap';
          wrap.dataset.page=String(pageNum);
          wrap.style.width=vp.width+'px';
          wrap.style.height=vp.height+'px';
          var canvas=document.createElement('canvas');
          var ctx=canvas.getContext('2d');
          var dpr=window.devicePixelRatio||1;
          canvas.width=Math.floor(vp.width*dpr);
          canvas.height=Math.floor(vp.height*dpr);
          canvas.style.width=vp.width+'px';
          canvas.style.height=vp.height+'px';
          ctx.scale(dpr,dpr);
          return pg.render({canvasContext:ctx,viewport:vp}).promise.then(function(){
            wrap.appendChild(canvas);
            if(watermark){
              var grid=document.createElement('div');
              grid.className='wm-grid';
              for(var w=0;w<24;w++){
                var s=document.createElement('span');
                s.textContent=watermark;
                grid.appendChild(s);
              }
              wrap.appendChild(grid);
            }
            viewer.appendChild(wrap);
            pageCanvases.push(wrap);
          });
        }).catch(function(pgErr){
          console.error('[WV-PDF] Error rendering page '+pageNum+': '+pgErr.message);
          var errWrap=document.createElement('div');
          errWrap.className='page-wrap';
          errWrap.style.width=(vw-16)+'px';errWrap.style.height='200px';
          errWrap.style.display='flex';errWrap.style.alignItems='center';errWrap.style.justifyContent='center';
          errWrap.innerHTML='<div style="color:#ef4444;font-size:12px;text-align:center">Page '+pageNum+' : erreur de rendu</div>';
          viewer.appendChild(errWrap);
          pageCanvases.push(errWrap);
        });
      });
    })(i);
  }
  return chain.catch(function(renderErr){
    console.error('[WV-PDF] renderAllPages chain error: '+renderErr.message);
    send({type:'error',message:'Erreur rendu pages: '+(renderErr.message||'unknown')});
  });
  }catch(critErr){
    console.error('[WV-PDF] renderAllPages critical: '+critErr.message);
    send({type:'error',message:'Erreur critique rendu: '+(critErr.message||'unknown')});
    return Promise.resolve();
  }
}

function goToPage(n){
  try{
  n=Math.max(1,Math.min(totalPages,n));
  currentPage=n;
  for(var i=0;i<pageCanvases.length;i++){
    if(i===n-1) pageCanvases[i].classList.add('active');
    else pageCanvases[i].classList.remove('active');
  }
  var el=pageCanvases[n-1];
  if(el && !document.body.classList.contains('mode-single')){
    el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  send({type:'pageChange',page:n});
  }catch(e){console.error('[WV] goToPage error:',e);}
}
window.goToPage=goToPage;

window._lastZoomLevel = 100;

function setZoom(z){
  try{
  if(z === window._lastZoomLevel) return;
  var ratio = z / window._lastZoomLevel;
  window._lastZoomLevel = z;
  zoomLevel = z;
  if (!pdfDoc) return;
  
  var vw = window.innerWidth;
  var dpr = window.devicePixelRatio || 1;
  
  // 1. Instant CSS resize for all pages (no layout jump)
  for(var i=0; i<pageCanvases.length; i++){
     var wrap = pageCanvases[i];
     var canvas = wrap.querySelector('canvas');
     if(wrap && canvas) {
       var w = parseFloat(wrap.style.width) * ratio;
       var h = parseFloat(wrap.style.height) * ratio;
       wrap.style.width = w + 'px';
       wrap.style.height = h + 'px';
       canvas.style.width = w + 'px';
       canvas.style.height = h + 'px';
     }
  }
  
  goToPage(currentPage);

  // 2. High-quality re-render function
  function rerenderPage(idx) {
    if(idx < 0 || idx >= totalPages) return Promise.resolve();
    var pageNum = idx + 1;
    return pdfDoc.getPage(pageNum).then(function(pg){
      var baseVp = pg.getViewport({scale:1});
      var scale = (vw-16)/baseVp.width * (zoomLevel/100);
      var vp = pg.getViewport({scale:scale});
      var wrap = pageCanvases[idx];
      var canvas = wrap.querySelector('canvas');
      if(!canvas) return;
      var ctx = canvas.getContext('2d');
      // Set high-res pixel dimensions
      canvas.width = Math.floor(vp.width * dpr);
      canvas.height = Math.floor(vp.height * dpr);
      ctx.scale(dpr, dpr);
      // Ensure CSS width matches exact viewport to avoid floating point drift
      wrap.style.width = vp.width + 'px';
      wrap.style.height = vp.height + 'px';
      canvas.style.width = vp.width + 'px';
      canvas.style.height = vp.height + 'px';
      return pg.render({canvasContext:ctx, viewport:vp}).promise;
    }).catch(function(rerr){console.error('[WV] rerenderPage '+idx+' error:',rerr);});
  }

  // 3. Re-render current page first, then the rest
  var chain = rerenderPage(currentPage - 1);
  for(var i=0; i<pageCanvases.length; i++){
    if(i !== currentPage - 1) {
       (function(idx){
         chain = chain.then(function(){ return rerenderPage(idx); });
       })(i);
    }
  }
  }catch(e){console.error('[WV] setZoom error:',e);}
}
window.setZoom=setZoom;

/* ── Update reading mode ── */
window.setReadingMode=function(mode){
  try{
  if(mode==='single'){
    document.body.classList.add('mode-single');
  }else{
    document.body.classList.remove('mode-single');
  }
  if(pdfDoc) goToPage(currentPage);
  }catch(e){console.error('[WV] setReadingMode error:',e);}
};

/* ── Update theme dynamically ── */
window.setTheme=function(theme){
  try{
  var bg=theme==='dark'?'#0b0f14':theme==='sepia'?'#f4ecd8':'#111827';
  document.body.style.background=bg;
  var f=theme==='dark'?'invert(1) hue-rotate(180deg) contrast(0.95)':theme==='sepia'?'sepia(0.4) saturate(0.9) contrast(0.95)':'none';
  var canvases=document.querySelectorAll('.page-wrap canvas');
  for(var i=0;i<canvases.length;i++){canvases[i].style.filter=f;}
  }catch(e){console.error('[WV] setTheme error:',e);}
};

var scrollTimer=null;
viewer.addEventListener('scroll',function(){
  if(scrollTimer)clearTimeout(scrollTimer);
  scrollTimer=setTimeout(function(){
    var vr=viewer.getBoundingClientRect();
    var mid=vr.top+vr.height/2;
    var best=null;
    for(var i=0;i<pageCanvases.length;i++){
      var r=pageCanvases[i].getBoundingClientRect();
      var d=Math.abs(r.top+r.height/2-mid);
      if(!best||d<best.d)best={idx:i,d:d};
    }
    if(best&&best.idx+1!==currentPage){
      currentPage=best.idx+1;
      // Also update active class
      for(var i=0;i<pageCanvases.length;i++){
        if(i===best.idx) pageCanvases[i].classList.add('active');
        else pageCanvases[i].classList.remove('active');
      }
      send({type:'pageChange',page:currentPage});
    }
  },150);
},{passive:true});

/* ── Swipe gestures ── */
var tStartX=0, tStartY=0;
document.addEventListener('touchstart',function(e){
  if(e.touches.length===1){
    tStartX=e.touches[0].clientX;
    tStartY=e.touches[0].clientY;
    send({type:'tap'});
  }
},{passive:true});
document.addEventListener('touchend',function(e){
  if(e.changedTouches.length!==1)return;
  // If native pinch-zoom is active, allow dragging instead of swiping page
  if(window.visualViewport && window.visualViewport.scale > 1.05) return;
  var dx=e.changedTouches[0].clientX-tStartX;
  var dy=e.changedTouches[0].clientY-tStartY;
  // Send swipe if it's mostly horizontal so we can paginate
  if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*2){
    send({type:'swipe',direction:dx<0?'next':'prev'});
  }
},{passive:true});
</script>
</body>
</html>`;
}

export default function ReaderScreen() {
  const { editionId } = useLocalSearchParams<{ editionId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    editions,
    loadEditionReader,
    saveProgress,
    getLocalProgress,
    currentSubscriber,
    currentDevices,
    settings,
  } = useApp();

  const edition = editions.find((e) => e.id === editionId);

  /* ── State ── */
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ttsState, setTtsState] = useState<TtsState>("idle");
  const [ttsStyle, setTtsStyle] = useState<TtsStyle>("posee");
  const [ttsAutoAdvance, setTtsAutoAdvance] = useState(true);
  const [ttsVoiceId, setTtsVoiceId] = useState<string>("auto");
  const [ttsVoices, setTtsVoices] = useState<SpeechVoice[]>([]);
  const [readerPages, setReaderPages] = useState<
    { pageNumber: number; text: string; paragraphs: string[] }[]
  >([]);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [pdfLocalUri, setPdfLocalUri] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [htmlFileUri, setHtmlFileUri] = useState<string | null>(null);
  const [readingTheme, setReadingTheme] = useState<ReadingTheme>("light");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchDone, setSearchDone] = useState(false);
  const [pageInput, setPageInput] = useState("1");
  const [pageInputActive, setPageInputActive] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [readingMode, setReadingMode] = useState<ReadingMode>("continuous");
  const [audioManifest, setAudioManifest] = useState<EditionAudioResponse | null>(null);
  const [audioManifestLoading, setAudioManifestLoading] = useState(false);
  const [audioGenerating, setAudioGenerating] = useState(false);
  const [isAiPlaying, setIsAiPlaying] = useState(false);
  const [editionToc, setEditionToc] = useState<EditionToc | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [tocSectionCollapsed, setTocSectionCollapsed] = useState<Record<string, boolean>>({ Annonces: true, "Publicité": true });

  const [webViewCrashed, setWebViewCrashed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const MAX_RETRIES = 3;

  const webViewRef = useRef<WebView>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const webViewReady = useRef(false);
  const pdfInjected = useRef(false);
  const savedStartPage = useRef(1);
  const ttsStoppedRef = useRef(false);
  const ttsPausedChunkRef = useRef<{ chunks: string[]; idx: number; page: number } | null>(null);
  const currentThemeRef = useRef<ReadingTheme>("light");
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTtsPage = useRef<number | null>(null);
  const progressSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioSoundRef = useRef<Audio.Sound | null>(null);
  const audioSegmentQueueRef = useRef<EditionAudioSegment[]>([]);

  const pdfUrl = edition?.pdfUrl ?? "";
  const effectiveNumPages = numPages || edition?.pages || 1;
  const watermarkLabel = currentSubscriber?.name
    ? `Propriété de ${currentSubscriber.name}`
    : "Propriété de l'abonné";

  /* ── Theme shorthand — used throughout render ── */
  const T = THEMES[readingTheme];

  /* ── Formatted title — matches web reader ── */
  const displayTitle = (edition?.title ?? "").replace(/^Cameroon\s+Tribune/i, "CT");
  const displaySubtitle = edition?.date ?? "";

  /* ── Device limit block ── */
  useEffect(() => {
    if (settings.autoBlock && settings.deviceLimit > 0 && currentDevices.length > settings.deviceLimit) {
      Alert.alert(
        "Appareil non autorisé",
        `Vous avez atteint la limite de ${settings.deviceLimit} appareil(s). Déconnectez un appareil depuis vos paramètres pour continuer.`,
        [
          { text: "Gérer mes appareils", onPress: () => router.replace("/(subscriber)/(tabs)/profil" as any) },
          { text: "Fermer", style: "cancel", onPress: () => router.back() },
        ]
      );
    }
  }, [settings.autoBlock, settings.deviceLimit, currentDevices.length, router]);

  /* ── Auto-hide controls ── */
  const resetControlsTimer = useCallback(() => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    setControlsVisible(true);
    controlsTimer.current = setTimeout(() => setControlsVisible(false), 5000);
  }, []);

  useEffect(() => {
    resetControlsTimer();
    return () => {
      if (controlsTimer.current) clearTimeout(controlsTimer.current);
    };
  }, [resetControlsTimer]);

  /* ── Sync page input ── */
  useEffect(() => {
    if (!pageInputActive) setPageInput(String(page));
  }, [page, pageInputActive]);

  /* ── Reader HTML (in-memory; passed directly to WebView) ── */
  const pdfHtml = useMemo(
    () => buildPdfHtml(watermarkLabel, readingTheme),
    [watermarkLabel, readingTheme]
  );

  /* ── Also write HTML to cache (best-effort) so the WebView has a baseUrl for relative assets ── */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cacheDir = FileSystem.cacheDirectory;
        if (!cacheDir) {
          console.warn("[READER] cacheDirectory is null — using inline HTML");
          return;
        }
        const htmlUri = cacheDir + "ct_reader.html";
        await FileSystem.writeAsStringAsync(htmlUri, pdfHtml);
        if (!mounted) return;
        setHtmlFileUri(htmlUri);
        console.log("[READER] HTML file written:", htmlUri);
      } catch (e: any) {
        console.error("[READER] Failed to write HTML file (will use inline HTML):", e?.message ?? e);
      }
    })();
    return () => { mounted = false; };
  }, [pdfHtml]);

  /* ── Theme change → push to WebView in real-time ── */
  useEffect(() => {
    if (currentThemeRef.current !== readingTheme && webViewReady.current) {
      currentThemeRef.current = readingTheme;
      webViewRef.current?.injectJavaScript(`setTheme('${readingTheme}'); true;`);
    }
  }, [readingTheme]);

  /* ── Reading mode change → push to WebView in real-time ── */
  const currentModeRef = useRef<ReadingMode>("continuous");
  useEffect(() => {
    if (currentModeRef.current !== readingMode && webViewReady.current) {
      currentModeRef.current = readingMode;
      webViewRef.current?.injectJavaScript(`setReadingMode('${readingMode}'); true;`);
    }
  }, [readingMode]);

  /* ── Download PDF binary ── */
  useEffect(() => {
    if (!editionId) return;
    let mounted = true;

    setPdfBase64(null);
    setPdfLocalUri(null);
    setDownloadProgress(0);
    setLoading(true);
    setLoadError(null);
    webViewReady.current = false;
    pdfInjected.current = false;
    setPage(1);
    setNumPages(0);
    savedStartPage.current = 1;

    (async () => {
      try {
        console.log(`[READER] ── Starting PDF load for edition ${editionId}`);
        console.log(`[READER] Bootstrap pdfUrl: "${pdfUrl}"`);

        /* Step 0: Check secure offline package */
        const securePath = (FileSystem.documentDirectory ?? "") + `secure_${editionId}.ctb`;
        const secureFileInfo = await FileSystem.getInfoAsync(securePath);
        if (secureFileInfo.exists && (secureFileInfo as any).size > 1000) {
          console.log(`[READER] Found secure offline package for ${editionId}`);
          if (mounted) {
            // Speed optimization: Pass URI to WebView instead of heavy Base64 injection
            setPdfLocalUri(securePath);
            setLoading(false);
          }
          return;
        }

        /* Step 1: Resolve the real PDF download URL */
        let resolvedUrl = pdfUrl;
        try {
          const freshUrl = await fetchEditionPdfUrl(editionId);
          if (freshUrl) {
            console.log(`[READER] Strapi-resolved PDF URL: ${freshUrl}`);
            resolvedUrl = freshUrl;
          } else {
            console.warn(`[READER] Strapi resolution returned null, using bootstrap pdfUrl`);
          }
        } catch (resolveErr: any) {
          console.warn(`[READER] Strapi resolution failed: ${resolveErr.message}, using bootstrap pdfUrl`);
        }

        if (!resolvedUrl) {
          if (mounted) {
            setLoadError("Aucun PDF disponible pour cette édition.");
            setLoading(false);
          }
          return;
        }

        console.log(`[READER] Final download URL: ${resolvedUrl}`);

        /* Step 2: Download the PDF file */
        const cacheDir = FileSystem.cacheDirectory;
        if (!cacheDir) { console.error("[READER] cacheDirectory is null"); return; }
        const localUri = cacheDir + "reader_" + editionId + ".pdf";

        const downloadPdf = async (url: string, dest: string, hdrs: Record<string, string>) => {
          const dl = FileSystem.createDownloadResumable(url, dest, { headers: hdrs }, (p) => {
            if (mounted && p.totalBytesExpectedToWrite > 0) {
              const pct = Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100);
              setDownloadProgress(pct);
            }
          });
          return dl.downloadAsync();
        };

        // Build headers — include auth only for same-origin Strapi URLs
        const headers: Record<string, string> = {};
        if (STRAPI_API_TOKEN && resolvedUrl.includes("strapiapp.com")) {
          headers["Authorization"] = `Bearer ${STRAPI_API_TOKEN}`;
        }

        console.log(`[READER] Downloading to: ${localUri}, auth: ${!!headers["Authorization"]}`);

        let result = await downloadPdf(resolvedUrl, localUri, headers);
        if (!mounted || !result) { console.warn("[READER] Download returned null"); return; }

        console.log(`[READER] Download status=${result.status}, uri=${result.uri}`);

        /* Step 2b: HTTP error check */
        if (result.status && result.status >= 400) {
          const errMsg = pdfDownloadErrorMessage(result.status);
          if (errMsg && mounted) { setLoadError(errMsg); setLoading(false); }
          return;
        }

        /* Step 3: Validate */
        const validationFileInfo = await FileSystem.getInfoAsync(result.uri);
        const fileSize = (validationFileInfo as any).size ?? 0;
        console.log(`[READER] File exists=${validationFileInfo.exists}, size=${fileSize}`);

        if (!validationFileInfo.exists || fileSize < 200) {
          if (mounted) { setLoadError("Fichier PDF vide ou corrompu."); setLoading(false); }
          return;
        }

        // Quick validation: read first bytes as base64 to check PDF magic
        const head64 = await FileSystem.readAsStringAsync(result.uri, { encoding: FileSystem.EncodingType.Base64 });
        const isPdf = head64.startsWith("JVBER"); // "JVBER" = base64 of "%PDF"
        console.log(`[READER] Head: "${head64.slice(0, 20)}..." isPdf=${isPdf}`);

        if (!isPdf && headers["Authorization"]) {
          // Maybe auth blocked it — retry without
          console.log("[READER] Retrying WITHOUT auth...");
          const retryUri = localUri + ".retry.pdf";
          const r2 = await downloadPdf(resolvedUrl, retryUri, {});
          if (r2) {
            const h2 = await FileSystem.readAsStringAsync(r2.uri, { encoding: FileSystem.EncodingType.Base64 });
            if (h2.startsWith("JVBER")) {
              console.log("[READER] Retry succeeded!");
              if (mounted) { setPdfLocalUri(r2.uri); setPdfBase64(h2); }
              return;
            }
          }
        }

        if (!isPdf) {
          // Log what we actually downloaded
          try {
            const textHead = await FileSystem.readAsStringAsync(result.uri, { encoding: FileSystem.EncodingType.UTF8 });
            console.error(`[READER] NOT PDF! Preview:\n${textHead.slice(0, 500)}`);
          } catch { /* binary data - expected */ }
          if (mounted) { setLoadError("Le fichier téléchargé n'est pas un PDF valide."); setLoading(false); }
          return;
        }

        /* Step 4: Store both local URI (preferred) and base64 (fallback) */
        console.log(`[READER] PDF valid! Setting localUri + base64 (${Math.round(head64.length * 0.75 / 1024)}KB)`);
        if (mounted) {
          setPdfLocalUri(result.uri);
          setPdfBase64(head64);
        }

      } catch (e: any) {
        console.error(`[READER] PDF download error:`, e);
        if (mounted) { setLoadError(e?.message || "Impossible de télécharger le PDF"); setLoading(false); }
      }
    })();

    return () => { mounted = false; };
  }, [pdfUrl, editionId]);

  /* ── Loading timeout (60s) ── */
  useEffect(() => {
    if (!editionId || !loading || loadError) return;
    loadTimeoutRef.current = setTimeout(() => {
      if (loading) {
        setLoadError("Le chargement du PDF prend trop de temps. Réessayez.");
        setLoading(false);
      }
    }, 60000);
    return () => {
      if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
    };
  }, [editionId, loading, loadError]);

  /* ── Audio IA manifest (if enabled in admin settings) ── */
  useEffect(() => {
    if (!settings.editionAudioEnabled || !editionId) return;
    let mounted = true;
    (async () => {
      setAudioManifestLoading(true);
      const manifest = await fetchEditionAudio(editionId);
      if (mounted) {
        setAudioManifest(manifest);
        setAudioManifestLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [editionId, settings.editionAudioEnabled]);

  /* ── Edition TOC (if structured view enabled) ── */
  useEffect(() => {
    if (!settings.enableStructuredView || !editionId) return;
    let mounted = true;
    (async () => {
      const toc = await fetchEditionToc(editionId);
      if (mounted) setEditionToc(toc);
    })();
    return () => { mounted = false; };
  }, [editionId, settings.enableStructuredView]);

  /* ── Cleanup: release Audio.Sound on unmount ── */
  useEffect(() => {
    return () => {
      audioSegmentQueueRef.current = [];
      if (audioSoundRef.current) {
        audioSoundRef.current.unloadAsync().catch(() => null);
        audioSoundRef.current = null;
      }
    };
  }, []);

  /* ── Load reader pages + saved progress ── */
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!editionId) return;
      try {
        const [content, localProgress] = await Promise.all([
          loadEditionReader(editionId),
          getLocalProgress(editionId),
        ]);
        if (!mounted) return;
        setReaderPages(content.readerPages ?? []);
        if (localProgress && localProgress > 0) {
          savedStartPage.current = localProgress;
          setPage(localProgress);
        }
      } catch {
        // reader pages not available — PDF-only mode
      }
    })();
    return () => {
      mounted = false;
      Speech.stop();
    };
  }, [editionId, getLocalProgress, loadEditionReader]);

  /* ── Inject PDF into WebView ── */
  const injectPdfData = useCallback(() => {
    try {
      if (!webViewRef.current || pdfInjected.current) return;
      if (!pdfLocalUri && !pdfBase64) return;
      pdfInjected.current = true;

      const startPage = savedStartPage.current;

      // PREFERRED: Load PDF from local file URL (no memory issues, no string size limits)
      if (pdfLocalUri) {
        console.log(`[READER] Injecting via file URL: ${pdfLocalUri}`);
        const js = `
        (function(){
          try {
            window._startPage = ${startPage};
            if (window.setReadingMode) window.setReadingMode('${readingMode}');
            console.log('[WV-INJECT] Loading PDF from URL: ${pdfLocalUri.replace(/'/g, "\\'")}');
            if(window.loadPdfFromUrl) {
              window.loadPdfFromUrl('${pdfLocalUri.replace(/'/g, "\\'")}');
            } else {
              console.error('[WV-INJECT] loadPdfFromUrl not available!');
              window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'loadPdfFromUrl not defined'}));
            }
          } catch(e) {
            console.error('[WV-INJECT] URL inject error: ' + e.message);
            window.ReactNativeWebView.postMessage(JSON.stringify({type:'urlLoadFailed',message:e.message}));
          }
        })();
        true;
      `;
        webViewRef.current.injectJavaScript(js);
        return;
      }

      // FALLBACK: Inject base64 data (for cases where file URL fails)
      if (pdfBase64) {
        console.log(`[READER] Injecting via base64 (${Math.round(pdfBase64.length * 0.75 / 1024)}KB)`);
        const chunkSize = 64000;
        const chunks: string[] = [];
        for (let i = 0; i < pdfBase64.length; i += chunkSize) {
          chunks.push(pdfBase64.substring(i, i + chunkSize));
        }
        const js = `
        (function(){
          try {
            var chunks = ${JSON.stringify(chunks)};
            var b64 = chunks.join('');
            var raw = atob(b64);
            var arr = new Uint8Array(raw.length);
            for(var i=0;i<raw.length;i++) arr[i]=raw.charCodeAt(i);
            window._pdfData = arr.buffer;
            window._startPage = ${startPage};
            if (window.setReadingMode) window.setReadingMode('${readingMode}');
            console.log('[WV-INJECT] base64 decoded: ' + arr.buffer.byteLength + ' bytes');
            if(window.loadPdfFromData) { window.loadPdfFromData(); }
            else { window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'loadPdfFromData not defined'})); }
          } catch(e) {
            console.error('[WV-INJECT] base64 error: ' + e.message);
            window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'Base64 inject: ' + e.message}));
          }
        })();
        true;
      `;
        webViewRef.current.injectJavaScript(js);
      }
    } catch (e: any) {
      console.error("[READER] injectPdfData error:", e);
      pdfInjected.current = false; // allow retry
      setLoadError("Erreur d'injection du PDF dans le lecteur.");
      setLoading(false);
    }
  }, [pdfLocalUri, pdfBase64]);

  /* ── When PDF data ready and WebView ready → inject once ── */
  useEffect(() => {
    if ((pdfLocalUri || pdfBase64) && webViewReady.current && !pdfInjected.current) {
      injectPdfData();
    }
  }, [pdfLocalUri, pdfBase64, injectPdfData]);

  /* ── Persist page progress (local + server) ── */
  useEffect(() => {
    if (editionId && page > 0) {
      saveProgress(editionId, page);
      // Debounce server sync (fire-and-forget, every 3s max)
      if (progressSyncTimer.current) clearTimeout(progressSyncTimer.current);
      if (currentSubscriber?.id) {
        progressSyncTimer.current = setTimeout(() => {
          syncProgressToServer(currentSubscriber.id, editionId, page).catch(() => { });
        }, 3000);
      }
    }
    return () => { if (progressSyncTimer.current) clearTimeout(progressSyncTimer.current); };
  }, [editionId, page, saveProgress, currentSubscriber?.id]);

  /* ── Load TTS voices ── */
  useEffect(() => {
    Speech.getAvailableVoicesAsync().then((voices) => {
      const french = voices.filter((v) => /^fr[-_]/i.test(v.language));
      setTtsVoices(french);
    }).catch(() => { });
  }, []);

  /* ── Check offline pin status ── */
  useEffect(() => {
    if (!editionId) { setIsPinned(false); return; }
    const securePath = (FileSystem.documentDirectory ?? "") + `secure_${editionId}.ctb`;
    FileSystem.getInfoAsync(securePath).then((info) => setIsPinned(info.exists)).catch(() => setIsPinned(false));
  }, [editionId]);

  /* ── Restore server progress on load ── */
  useEffect(() => {
    if (!editionId || !currentSubscriber?.id) return;
    let mounted = true;
    fetchServerProgress(currentSubscriber.id, editionId).then((serverPage) => {
      if (!mounted || !serverPage || serverPage <= 1) return;
      // Use server progress if higher than local
      setPage((localPage) => serverPage > localPage ? serverPage : localPage);
    }).catch(() => { });
    return () => { mounted = false; };
  }, [editionId, currentSubscriber?.id]);

  /* ── Page navigation ── */
  function goToPage(n: number) {
    const p = Math.min(effectiveNumPages, Math.max(1, n));
    setPage(p);
    webViewRef.current?.injectJavaScript(`goToPage(${p}); true;`);
    resetControlsTimer();
  }

  function goToPrev() {
    if (page > 1) goToPage(page - 1);
  }
  function goToNext() { if (page < effectiveNumPages) goToPage(page + 1); }

  function handlePageInputSubmit() {
    const n = parseInt(pageInput, 10);
    if (Number.isFinite(n) && n >= 1 && n <= effectiveNumPages) {
      goToPage(n);
    } else {
      setPageInput(String(page));
    }
    setPageInputActive(false);
    Keyboard.dismiss();
  }

  /* ── Zoom ── */
  function zoomIn() {
    const next = Math.min(250, zoom + 20);
    setZoom(next);
    webViewRef.current?.injectJavaScript(`setZoom(${next}); true;`);
    resetControlsTimer();
  }
  function zoomOut() {
    const next = Math.max(40, zoom - 20);
    setZoom(next);
    webViewRef.current?.injectJavaScript(`setZoom(${next}); true;`);
    resetControlsTimer();
  }
  function zoomReset() {
    setZoom(100);
    webViewRef.current?.injectJavaScript("setZoom(100); true;");
    resetControlsTimer();
  }

  /* ================================================================ */
  /*  TTS ENGINE — 3 styles, pause/resume, voice, auto-advance        */
  /* ================================================================ */

  function stopTTS() {
    try {
      ttsStoppedRef.current = true;
      ttsPausedChunkRef.current = null;
      Speech.stop();
      setTtsState("idle");
    } catch (e) { console.error("[READER] stopTTS error:", e); setTtsState("idle"); }
  }

  function pauseTTS() {
    try {
      ttsStoppedRef.current = true;
      Speech.stop();
      setTtsState("paused");
    } catch (e) { console.error("[READER] pauseTTS error:", e); setTtsState("idle"); }
  }

  function resumeTTS() {
    try {
      if (!ttsPausedChunkRef.current) return;
      const { chunks, idx, page: pg } = ttsPausedChunkRef.current;
      ttsStoppedRef.current = false;
      setTtsState("loading");
      speakChain(chunks, idx, ttsStyle, pg);
    } catch (e) { console.error("[READER] resumeTTS error:", e); setTtsState("idle"); }
  }

  /** Pick the best French voice for TTS */
  function pickVoiceOptions(): { voice?: string } {
    if (ttsVoiceId !== "auto") {
      const exists = ttsVoices.some((v) => v.identifier === ttsVoiceId);
      if (exists) return { voice: ttsVoiceId };
    }
    // Auto: prefer network/premium-sounding French voices
    if (ttsVoices.length > 0) {
      const scored = ttsVoices.map((v) => {
        let s = 0;
        const n = v.name.toLowerCase();
        if (/premium|enhanced|neural|natural|wavenet|studio/i.test(n)) s += 40;
        if (/google/i.test(n)) s += 20;
        if (v.language === "fr-FR") s += 10;
        if (/female|femme|amelie|audrey|virginie|lea/i.test(n)) s += 5;
        return { voice: v, score: s };
      });
      scored.sort((a, b) => b.score - a.score);
      return { voice: scored[0].voice.identifier };
    }
    return {};
  }

  /* ── Stop server AI audio ── */
  const stopServerAudio = useCallback(async () => {
    audioSegmentQueueRef.current = [];
    if (audioSoundRef.current) {
      try {
        await audioSoundRef.current.stopAsync();
        await audioSoundRef.current.unloadAsync();
      } catch { /* ignore */ }
      audioSoundRef.current = null;
    }
    setIsAiPlaying(false);
  }, []);

  /* ── Play server audio segments sequentially ── */
  const playServerAudioSequence = useCallback(async (segments: EditionAudioSegment[], startSegmentIdx = 0) => {
    audioSegmentQueueRef.current = segments;
    try { await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true }); } catch { /* ignore */ }
    for (let i = startSegmentIdx; i < segments.length; i++) {
      if (audioSegmentQueueRef.current.length === 0) break;
      const seg = segments[i];
      try {
        if (audioSoundRef.current) {
          await audioSoundRef.current.unloadAsync().catch(() => null);
          audioSoundRef.current = null;
        }
        const { sound } = await Audio.Sound.createAsync({ uri: seg.audioUrl }, { shouldPlay: true });
        audioSoundRef.current = sound;
        setIsAiPlaying(true);
        await new Promise<void>((resolve) => {
          sound.setOnPlaybackStatusUpdate((status: any) => {
            if (!status.isLoaded || status.didJustFinish) resolve();
          });
        });
        if (seg.pageNumbers?.[0]) setPage(seg.pageNumbers[0]);
      } catch (err: any) {
        console.warn(`[AUDIO-IA] Segment ${seg.id} error:`, err?.message ?? err);
      }
    }
    setIsAiPlaying(false);
    audioSoundRef.current = null;
  }, []);

  /* ── Request generation then play ── */
  const requestAndPlayAudio = useCallback(async () => {
    if (!editionId) return;
    setAudioGenerating(true);
    const manifest = await ensureEditionAudio(editionId, false);
    setAudioGenerating(false);
    if (manifest) {
      setAudioManifest(manifest);
      if (manifest.audioStatus === "ready" && manifest.audioSegments?.length > 0) {
        await playServerAudioSequence(manifest.audioSegments);
      }
    }
  }, [editionId, playServerAudioSequence]);

  /** Speak chunks sequentially with pauses matching the selected style */
  function speakChain(chunks: string[], startIdx: number, style: TtsStyle, targetPage: number) {
    try {
      if (ttsStoppedRef.current || startIdx >= chunks.length) {
        if (!ttsStoppedRef.current) {
          ttsPausedChunkRef.current = null;
          setTtsState("idle");
          // Auto-advance to next page
          if (ttsAutoAdvance && targetPage < effectiveNumPages) {
            const nextPage = targetPage + 1;
            goToPage(nextPage);
            setTimeout(() => {
              if (!ttsStoppedRef.current) speakPage(nextPage);
            }, 900);
          }
        }
        return;
      }

      // Save current position for pause/resume
      ttsPausedChunkRef.current = { chunks, idx: startIdx, page: targetPage };

      const cfg = TTS_STYLES[style];
      const endsWithTerminal = /[.!?…]\s*$/.test(chunks[startIdx]);
      const pauseMs = endsWithTerminal ? cfg.pauseMs : Math.round(cfg.pauseMs * 0.4);

      const voiceOpts = pickVoiceOptions();
      Speech.speak(chunks[startIdx], {
        language: "fr-FR",
        rate: cfg.rate,
        pitch: cfg.pitch,
        ...voiceOpts,
        onStart: () => setTtsState("playing"),
        onDone: () => {
          if (ttsStoppedRef.current) return;
          if (pauseMs > 0 && startIdx + 1 < chunks.length) {
            setTimeout(() => speakChain(chunks, startIdx + 1, style, targetPage), pauseMs);
          } else {
            speakChain(chunks, startIdx + 1, style, targetPage);
          }
        },
        onError: () => {
          if (ttsStoppedRef.current) return;
          speakChain(chunks, startIdx + 1, style, targetPage);
        },
        onStopped: () => {
          // Don't reset to idle if this was a pause (ttsState will be "paused" via pauseTTS)
        },
      });
    } catch (e) {
      console.error("[READER] speakChain error:", e);
      setTtsState("idle");
      ttsPausedChunkRef.current = null;
    }
  }

  /** Speak the given page: server AI audio first, then device TTS fallback */
  async function speakPage(targetPage?: number) {
    try {
      const pg = targetPage ?? page;

      // Toggle AI audio if playing
      if (isAiPlaying) {
        await stopServerAudio();
        return;
      }

      // Use server audio when admin-enabled and manifest is ready
      if (settings.editionAudioEnabled && audioManifest?.audioStatus === "ready" && audioManifest.audioSegments?.length > 0) {
        const startSeg = audioManifest.audioSegments.find((s) => s.pageNumbers.includes(pg)) ?? audioManifest.audioSegments[0];
        await playServerAudioSequence(audioManifest.audioSegments, audioManifest.audioSegments.indexOf(startSeg));
        return;
      }

      // Toggle: if playing → pause; if paused → resume
      if (ttsState === "playing") {
        pauseTTS();
        return;
      }
      if (ttsState === "paused") {
        resumeTTS();
        return;
      }

      ttsStoppedRef.current = false;
      ttsPausedChunkRef.current = null;
      setTtsState("loading");

      // Try readerPages first (OCR text from API)
      const rp = readerPages.find((p) => p.pageNumber === pg);
      const textToRead = rp?.text?.trim() || rp?.paragraphs?.join(" ")?.trim();

      if (!textToRead) {
        // Request text extraction from WebView's pdf.js
        pendingTtsPage.current = pg;
        webViewRef.current?.injectJavaScript(`extractTextForPage(${pg}); true;`);
        return;
      }

      const chunks = chunkTextForTTS(textToRead);
      if (chunks.length === 0) {
        setTtsState("idle");
        return;
      }
      speakChain(chunks, 0, ttsStyle, pg);
    } catch (e) {
      console.error("[READER] speakPage error:", e);
      setTtsState("idle");
    }
  }

  /* ================================================================ */
  /*  SEARCH                                                           */
  /* ================================================================ */

  function handleSearch() {
    try {
      if (!searchQuery.trim()) return;
      setSearching(true);
      setSearchDone(false);
      setSearchResults([]);

      if (readerPages.length > 0) {
        const scored: SearchResult[] = [];
        for (const rp of readerPages) {
          const score = scorePageMatch(rp, searchQuery);
          if (score > 0) {
            scored.push({ pageNumber: rp.pageNumber, snippet: buildSearchExcerpt(rp.text ?? "", searchQuery), score });
          }
        }
        scored.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        setSearchResults(scored);
        setSearchDone(true);
        setSearching(false);
        return;
      }

      // Fallback: search via WebView pdf.js text extraction
      webViewRef.current?.injectJavaScript(`searchText('${searchQuery.replace(/'/g, "\\'")}'); true;`);
    } catch (e) {
      console.error("[READER] handleSearch error:", e);
      setSearching(false);
      setSearchDone(true);
    }
  }

  function goToSearchResult(r: SearchResult) {
    goToPage(r.pageNumber);
    setSearchOpen(false);
  }

  /* ── WebView message handler ── */
  function onWebViewMessage(event: { nativeEvent: { data: string } }) {
    let msg: any;
    try {
      msg = JSON.parse(event?.nativeEvent?.data ?? "{}");
    } catch {
      console.warn("[READER-WV] Unparseable message:", event?.nativeEvent?.data?.slice(0, 200));
      return;
    }
    try {
      console.log(`[READER-WV] Message: ${msg.type}`, msg.type === "pageText" ? `(page ${msg.pageNumber})` : msg.type === "error" ? msg.message : "");
      switch (msg.type) {
        case "ready":
          console.log("[READER-WV] WebView ready, localUri:", !!pdfLocalUri, "base64:", !!pdfBase64, "injected:", pdfInjected.current);
          webViewReady.current = true;
          if ((pdfLocalUri || pdfBase64) && !pdfInjected.current) injectPdfData();
          break;
        case "pageChange":
          setPage(msg.page);
          break;
        case "swipe":
          if (msg.direction === "next") goToNext();
          else if (msg.direction === "prev") goToPrev();
          break;
        case "loaded":
          console.log(`[READER-WV] PDF loaded! numPages=${msg.numPages}`);
          setLoading(false);
          if (loadTimeoutRef.current) clearTimeout(loadTimeoutRef.current);
          if (msg.numPages) setNumPages(msg.numPages);
          if (savedStartPage.current > 1)
            webViewRef.current?.injectJavaScript(`goToPage(${savedStartPage.current}); true;`);
          break;
        case "urlLoadFailed":
          // File URL approach failed — fallback to base64 injection
          console.warn(`[READER-WV] URL load failed: ${msg.message}, falling back to base64...`);
          try {
            if (pdfBase64 && webViewRef.current) {
              pdfInjected.current = true; // prevent re-entry
              const startPage = savedStartPage.current;
              const chunkSize = 64000;
              const b64chunks: string[] = [];
              for (let i = 0; i < pdfBase64.length; i += chunkSize) {
                b64chunks.push(pdfBase64.substring(i, i + chunkSize));
              }
              const fallbackJs = `
              (function(){
                try {
                  var chunks = ${JSON.stringify(b64chunks)};
                  var b64 = chunks.join('');
                  var raw = atob(b64);
                  var arr = new Uint8Array(raw.length);
                  for(var i=0;i<raw.length;i++) arr[i]=raw.charCodeAt(i);
                  window._pdfData = arr.buffer;
                  window._startPage = ${startPage};
                  console.log('[WV-FALLBACK] base64 decoded: '+arr.buffer.byteLength+' bytes');
                  if(window.loadPdfFromData) window.loadPdfFromData();
                  else window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'loadPdfFromData missing'}));
                } catch(e) {
                  console.error('[WV-FALLBACK] error: '+e.message);
                  window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:'Fallback: '+e.message}));
                }
              })(); true;
            `;
              webViewRef.current.injectJavaScript(fallbackJs);
            } else {
              setLoadError("Impossible de charger le PDF.");
              setLoading(false);
            }
          } catch (fallbackErr: any) {
            console.error("[READER-WV] Fallback injection error:", fallbackErr);
            setLoadError("Erreur lors du chargement du PDF.");
            setLoading(false);
          }
          break;
        case "error":
          console.error(`[READER-WV] PDF.js error: ${msg.message}`);
          setLoadError(msg.message ?? "Impossible de charger le PDF.");
          setLoading(false);
          break;
        case "tap":
          resetControlsTimer();
          break;
        case "swipe":
          if (msg.direction === "next") goToNext();
          else goToPrev();
          break;
        case "searchResults":
          setSearchResults(msg.results ?? []);
          setSearchDone(true);
          setSearching(false);
          break;
        case "pageText":
          try {
            if (pendingTtsPage.current === msg.pageNumber) {
              pendingTtsPage.current = null;
              const text = msg.text?.trim() || "";
              if (!text) { setTtsState("idle"); return; }
              const chunks = chunkTextForTTS(text);
              if (chunks.length === 0) { setTtsState("idle"); return; }
              speakChain(chunks, 0, ttsStyle, msg.pageNumber);
            }
          } catch (ttsErr) { console.error("[READER-WV] pageText TTS error:", ttsErr); setTtsState("idle"); }
          break;
      }
    } catch (e: any) {
      console.error("[READER-WV] Failed to parse WebView message:", e?.message, event?.nativeEvent?.data?.slice(0, 200));
    }
  }

  /* ── Retry handler ── */
  function handleRetry() {
    if (retryCount >= MAX_RETRIES) {
      setLoadError("Échec après plusieurs tentatives. Vérifiez votre connexion et réessayez plus tard.");
      return;
    }
    setRetryCount((c) => c + 1);
    setLoadError(null);
    setLoading(true);
    setPdfBase64(null);
    setPdfLocalUri(null);
    setHtmlFileUri(null);
    setDownloadProgress(0);
    setWebViewCrashed(false);
    webViewReady.current = false;
    pdfInjected.current = false;
  }

  /* ── WebView crash recovery (iOS + Android) ── */
  function handleWebViewCrash(syntheticEvent?: any) {
    console.error("[READER] WebView process terminated/crashed", syntheticEvent?.nativeEvent);
    try { Speech.stop(); } catch { }
    setWebViewCrashed(true);
    setLoading(false);
    webViewReady.current = false;
    pdfInjected.current = false;
  }

  /* ── WebView HTTP error ── */
  function handleWebViewHttpError(syntheticEvent: any) {
    const { statusCode, description } = syntheticEvent?.nativeEvent ?? {};
    console.error(`[READER] WebView HTTP error: ${statusCode} ${description}`);
    // Don't set loadError for non-critical HTTP errors (e.g. analytics, fonts)
    // Only fail if it's the main page load
    if (statusCode >= 400) {
      setLoadError(`Erreur réseau (HTTP ${statusCode}). Réessayez.`);
      setLoading(false);
    }
  }

  /* ── WebView generic error ── */
  function handleWebViewError(syntheticEvent: any) {
    const { code, description } = syntheticEvent?.nativeEvent ?? {};
    console.error(`[READER] WebView error: code=${code} desc=${description}`);
    // ERR_FILE_NOT_FOUND is expected if HTML hasn't written yet; ignore -999 (cancelled)
    if (code === -999) return;
    setLoadError(description || "Erreur de chargement du lecteur PDF.");
    setLoading(false);
  }

  /* ── Offline pin handler ── */
  async function handlePinOffline() {
    if (isPinned || !pdfBase64 || !editionId) return;
    try {
      const securePath = (FileSystem.documentDirectory ?? "") + `secure_${editionId}.ctb`;
      const securedContent = "CT-SECURE::" + pdfBase64;
      await FileSystem.writeAsStringAsync(securePath, securedContent);
      setIsPinned(true);
    } catch {
      // Silently fail if space issues
    }
  }

  /** Render highlighted search snippet */
  function renderHighlightedSnippet(snippet: string, query: string) {
    const nq = normalizeSearch(query);
    if (!nq) return <Text style={styles.searchResultSnippet} numberOfLines={2}>{snippet}</Text>;
    const normSnippet = normalizeSearch(snippet);
    const parts: { text: string; hl: boolean }[] = [];
    let cursor = 0, searchFrom = 0;
    while (searchFrom < normSnippet.length) {
      const idx = normSnippet.indexOf(nq, searchFrom);
      if (idx === -1) break;
      if (idx > cursor) parts.push({ text: snippet.slice(cursor, idx), hl: false });
      parts.push({ text: snippet.slice(idx, idx + nq.length), hl: true });
      cursor = idx + nq.length;
      searchFrom = cursor;
    }
    if (cursor < snippet.length) parts.push({ text: snippet.slice(cursor), hl: false });
    if (parts.length === 0) return <Text style={styles.searchResultSnippet} numberOfLines={2}>{snippet}</Text>;
    return (
      <Text style={styles.searchResultSnippet} numberOfLines={2}>
        {parts.map((p, i) =>
          p.hl ? (
            <Text key={i} style={styles.searchHighlight}>{p.text}</Text>
          ) : (
            <Text key={i}>{p.text}</Text>
          )
        )}
      </Text>
    );
  }

  /* ================================================================ */
  /*  GUARD                                                            */
  /* ================================================================ */
  if (!edition) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, backgroundColor: T.viewerBg }]}>
        <StatusBar barStyle={T.statusBar} backgroundColor={T.headerBg} />
        <View style={[styles.header, { backgroundColor: T.headerBg, borderBottomColor: T.border }]}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backPill, { backgroundColor: T.surfaceMuted }]}>
            <Ionicons name="arrow-back" size={18} color={T.textSecondary} />
            <Text style={[styles.backPillText, { color: T.textSecondary }]}>Retour</Text>
          </Pressable>
          <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Édition introuvable</Text>
        </View>
      </View>
    );
  }

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */
  const progressPct = effectiveNumPages > 0 ? Math.round((page / effectiveNumPages) * 100) : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: T.viewerBg }]}>
      <StatusBar barStyle={T.statusBar} backgroundColor="transparent" translucent />

      {/* ── HEADER ── */}
      {controlsVisible && (
        <View style={[styles.header, { backgroundColor: T.headerBg, borderBottomColor: T.border }]}>
          <View style={styles.headerLeft}>
            <Pressable onPress={() => router.back()} hitSlop={12} style={[styles.backPill, { backgroundColor: "transparent" }]}>
              <Ionicons name="arrow-back" size={24} color={T.textSecondary} />
            </Pressable>
            <View style={styles.headerTitleBlock}>
              <Text style={[styles.headerTitle, { color: T.textPrimary }]} numberOfLines={1}>{displayTitle}</Text>
              <Text style={[styles.headerSubtitle, { color: T.textMuted }]} numberOfLines={1}>
                {displaySubtitle}  <Text style={{ color: T.emerald }}> • </Text>  <Text style={{ textTransform: 'uppercase' }}>{watermarkLabel}</Text>
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            {/* Audio IA badge — visible only when feature is admin-enabled */}
            {settings.editionAudioEnabled && (
              <Pressable
                onPress={() => {
                  if (isAiPlaying) { stopServerAudio(); }
                  else if (audioManifest?.audioStatus === "ready") { speakPage(); }
                  else if (!audioGenerating && !audioManifestLoading) { requestAndPlayAudio(); }
                }}
                hitSlop={8}
                style={[styles.headerIconBtn, { borderColor: T.borderLight },
                  isAiPlaying && { backgroundColor: T.accent + "33", borderColor: T.accent },
                  audioManifest?.audioStatus === "ready" && !isAiPlaying && { borderColor: T.emerald }
                ]}>
                {(audioManifestLoading || audioGenerating) ? (
                  <ActivityIndicator size={16} color={T.accent} />
                ) : (
                  <Ionicons
                    name={isAiPlaying ? "pause" : audioManifest?.audioStatus === "ready" ? "musical-notes" : audioManifest?.audioStatus === "generating" ? "hourglass-outline" : "musical-notes-outline"}
                    size={18}
                    color={isAiPlaying ? T.accent : audioManifest?.audioStatus === "ready" ? T.emerald : T.textMuted}
                  />
                )}
              </Pressable>
            )}
            {/* TTS Indicator / Toggle */}
            <Pressable onPress={() => speakPage()} hitSlop={8}
              style={[styles.headerIconBtn, { borderColor: T.borderLight }, (ttsState === "playing" || ttsState === "paused") && { backgroundColor: T.ctGreen + "1A", borderColor: T.ctGreen }]}>
              {ttsState === "loading" ? (
                <ActivityIndicator size={16} color={T.ctGreen} />
              ) : (
                <Ionicons
                  name={ttsState === "playing" ? "pause" : ttsState === "paused" ? "play" : "headset-outline"}
                  size={18}
                  color={ttsState === "playing" || ttsState === "paused" ? T.ctGreen : T.textMuted}
                />
              )}
            </Pressable>
            {(ttsState === "playing" || ttsState === "paused") && (
              <Pressable onPress={stopTTS} hitSlop={8} style={[styles.headerIconBtn, { borderColor: T.borderLight }]}>
                <Ionicons name="stop-circle-outline" size={18} color={T.danger} />
              </Pressable>
            )}
            {/* TOC button — visible when TOC is loaded */}
            {editionToc && editionToc.entries.length > 0 && (
              <Pressable onPress={() => setTocOpen(true)} hitSlop={8}
                style={[styles.headerIconBtn, { borderColor: T.borderLight }, tocOpen && { backgroundColor: T.ctGreen + "1A", borderColor: T.ctGreen }]}>
                <Ionicons name="list-outline" size={18} color={tocOpen ? T.ctGreen : T.textMuted} />
              </Pressable>
            )}
            <View style={[styles.headerSep, { backgroundColor: "transparent" }]} />
            <Pressable onPress={() => setSearchOpen(true)} hitSlop={8} style={[styles.headerIconBtn, { borderColor: T.borderLight }]}>
              <Ionicons name="search-outline" size={18} color={T.textMuted} />
            </Pressable>
            <Pressable onPress={() => setSettingsOpen(true)} hitSlop={8} style={[styles.headerIconBtn, { borderColor: T.borderLight }, settingsOpen && { backgroundColor: T.ctGreen, borderColor: T.ctGreen }]}>
              <Ionicons name="options-outline" size={18} color={settingsOpen ? "#fff" : T.textMuted} />
            </Pressable>
          </View>
        </View>
      )}

      {/* ── PROGRESS BAR (thin, top of viewer) ── */}
      <View style={[styles.progressLine, { backgroundColor: T.borderLight }]}>
        <View style={[styles.progressLineFill, { width: `${progressPct}%` as any, backgroundColor: T.emerald }]} />
      </View>

      {/* ── VIEWER ── */}
      <View style={[styles.viewer, { backgroundColor: T.viewerBg }]}>
        {loading && (
          <View style={[styles.loadingOverlay, { backgroundColor: T.viewerBg }]}>
            <ActivityIndicator size="large" color={T.accent} />
            {!pdfBase64 && downloadProgress > 0 && downloadProgress < 100 ? (
              <View style={styles.dlProgressContainer}>
                <View style={[styles.dlProgressTrack, { backgroundColor: T.border }]}>
                  <View style={[styles.dlProgressBar, { backgroundColor: T.ctGreen, width: `${downloadProgress}%` as any }]} />
                </View>
                <Text style={[styles.dlProgressText, { color: T.ctGreen }]}>Chargement {downloadProgress}%</Text>
              </View>
            ) : (
              <Text style={[styles.loadingText, { color: T.textMuted }]}>
                Chargement en cours...
              </Text>
            )}
          </View>
        )}
        {(loadError || webViewCrashed) ? (
          <View style={[styles.loadingOverlay, { backgroundColor: T.viewerBg }]}>
            <Ionicons name={webViewCrashed ? "skull-outline" : "alert-circle-outline"} size={48} color={T.danger} />
            <Text style={[styles.loadingText, { color: T.danger, marginTop: 12 }]}>
              {webViewCrashed ? "Le lecteur PDF a cessé de fonctionner." : loadError}
            </Text>
            {retryCount > 0 && retryCount < MAX_RETRIES && (
              <Text style={[styles.loadingText, { color: T.textMuted, fontSize: 11, marginTop: 4 }]}>
                Tentative {retryCount}/{MAX_RETRIES}
              </Text>
            )}
            {retryCount >= MAX_RETRIES ? (
              <View style={{ alignItems: "center", marginTop: 20 }}>
                <Text style={[styles.loadingText, { color: T.textMuted, fontSize: 12 }]}>
                  Nombre maximal de tentatives atteint.
                </Text>
                <Pressable onPress={() => router.back()} style={[styles.retryBtn, { backgroundColor: T.surfaceMuted, marginTop: 12 }]}>
                  <Text style={[styles.retryText, { color: T.textSecondary }]}>Retour</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={handleRetry} style={[styles.retryBtn, { backgroundColor: T.accent }]}>
                <Text style={styles.retryText}>Réessayer</Text>
              </Pressable>
            )}
          </View>
        ) : pdfUrl ? (
          <WebView
            key={`${editionId}-${retryCount}`}
            ref={webViewRef}
            source={htmlFileUri ? { uri: htmlFileUri } : { html: pdfHtml }}
            style={styles.webview}
            onMessage={onWebViewMessage}
            onError={handleWebViewError}
            onHttpError={handleWebViewHttpError}
            onContentProcessDidTerminate={handleWebViewCrash}
            onRenderProcessGone={handleWebViewCrash}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            allowFileAccessFromFileURLs
            allowUniversalAccessFromFileURLs
            mixedContentMode="always"
            originWhitelist={["*"]}
            scrollEnabled={true}
            bounces={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            androidLayerType="hardware"
            setBuiltInZoomControls={true}
            setDisplayZoomControls={false}
            textZoom={100}
          />
        ) : (
          <View style={[styles.loadingOverlay, { backgroundColor: T.viewerBg }]}>
            <Ionicons name="document-outline" size={48} color={T.textMuted} />
            <Text style={[styles.loadingText, { color: T.textMuted, marginTop: 12 }]}>
              Aucun PDF disponible pour cette édition.
            </Text>
          </View>
        )}
      </View>

      {/* ── FOOTER ── */}
      {controlsVisible && (
        <View style={[styles.footer, { backgroundColor: T.footerBg, borderTopColor: T.border, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable onPress={goToPrev} disabled={page <= 1} hitSlop={12}
            style={[styles.footerNavBtn, page <= 1 && styles.footerNavBtnDisabled]}>
            <Ionicons name="chevron-back" size={22} color={page <= 1 ? T.borderLight : T.textSecondary} />
          </Pressable>

          <View style={styles.footerCenter}>
            <View style={[styles.pageInputRow, { backgroundColor: T.surfaceMuted, borderColor: T.border }]}>
              <TextInput
                style={[styles.pageInputField, { color: T.textPrimary }]}
                value={pageInput}
                onChangeText={(t) => { setPageInput(t.replace(/[^0-9]/g, "")); setPageInputActive(true); }}
                onSubmitEditing={handlePageInputSubmit}
                onBlur={() => { setPageInputActive(false); setPageInput(String(page)); }}
                keyboardType="number-pad"
                returnKeyType="go"
                selectTextOnFocus
                maxLength={4}
              />
              <Text style={[styles.pageSep, { color: T.textMuted }]}>/</Text>
              <Text style={[styles.pageTotal, { color: T.textMuted }]}>{effectiveNumPages}</Text>
            </View>
            <Text style={[styles.pagePercent, { color: T.textMuted }]}>{progressPct}%</Text>
          </View>

          <Pressable onPress={goToNext} disabled={page >= effectiveNumPages} hitSlop={12}
            style={[styles.footerNavBtn, page >= effectiveNumPages && styles.footerNavBtnDisabled]}>
            <Ionicons name="chevron-forward" size={22} color={page >= effectiveNumPages ? T.borderLight : T.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* ── SETTINGS BOTTOM SHEET ── */}
      <Modal visible={settingsOpen} transparent animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSettingsOpen(false)}>
          <Pressable style={[styles.settingsSheet, { backgroundColor: T.surface }]} onPress={() => { }}>
            <View style={[styles.sheetHandle, { backgroundColor: T.border }]} />
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
              {/* ── Zoom Control ── */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Zoom</Text>
              <View style={styles.zoomRow}>
                <Pressable onPress={zoomOut} style={[styles.zoomBtn, { backgroundColor: T.surfaceMuted }]}>
                  <Ionicons name="remove" size={20} color={T.textSecondary} />
                </Pressable>
                <Pressable onPress={zoomReset} hitSlop={8}>
                  <Text style={[styles.zoomLabel, { color: T.textPrimary }]}>{zoom}%</Text>
                </Pressable>
                <Pressable onPress={zoomIn} style={[styles.zoomBtn, { backgroundColor: T.surfaceMuted }]}>
                  <Ionicons name="add" size={20} color={T.textSecondary} />
                </Pressable>
              </View>

              {/* ── Reading Mode ── */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Mode de lecture</Text>
              <View style={styles.modeRow}>
                {MODE_OPTIONS.map((m) => (
                  <Pressable key={m.key} onPress={() => setReadingMode(m.key)}
                    style={[styles.modeCard, { backgroundColor: T.surfaceMuted, borderColor: readingMode === m.key ? T.ctGreen : "transparent" }]}>
                    <Ionicons name={m.icon as any} size={20} color={readingMode === m.key ? T.ctGreen : T.textMuted} />
                    <Text style={[styles.modeCardLabel, { color: readingMode === m.key ? T.ctGreen : T.textSecondary }]}>{m.label}</Text>
                    <Text style={[styles.modeCardDesc, { color: T.textMuted }]}>{m.desc}</Text>
                  </Pressable>
                ))}
              </View>

              {/* ── Theme Selection ── */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Thème visuel</Text>
              <View style={styles.themeRow}>
                {([
                  { key: "light" as ReadingTheme, label: "Clair", bg: "#ffffff", line: "#d1d5db" },
                  { key: "sepia" as ReadingTheme, label: "Sépia", bg: "#f4ecd8", line: "#c4b48a" },
                  { key: "dark" as ReadingTheme, label: "Sombre", bg: "#1a1f2e", line: "#64748b" },
                ] as const).map((t) => (
                  <Pressable key={t.key} onPress={() => setReadingTheme(t.key)}
                    style={[styles.themeCard, { borderColor: readingTheme === t.key ? T.ctGreen : "transparent" }]}>
                    <View style={[styles.themePreview, { backgroundColor: t.bg, borderColor: T.border }]}>
                      <View style={[styles.themeLine, { backgroundColor: t.line, width: "80%" }]} />
                      <View style={[styles.themeLine, { backgroundColor: t.line, width: "60%", opacity: 0.6 }]} />
                      <View style={[styles.themeLine, { backgroundColor: t.line, width: "70%", opacity: 0.4 }]} />
                    </View>
                    <Text style={[styles.themeLabel, { color: readingTheme === t.key ? T.ctGreen : T.textMuted }]}>{t.label}</Text>
                    {readingTheme === t.key && (
                      <View style={styles.themeCheck}>
                        <Ionicons name="checkmark-circle" size={16} color={T.ctGreen} />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>

              {/* ── Audio IA ── */}
              {settings.editionAudioEnabled && (
                <>
                  <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Audio IA</Text>
                  <View style={[styles.toggleRow, { marginBottom: 12 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.toggleLabel, { color: T.textSecondary }]}>Audio généré par IA</Text>
                      <Text style={[{ color: T.textMuted, fontSize: 11 }]}>
                        {audioManifest?.audioStatus === "ready" ? `Prêt • ${audioManifest.audioProvider ?? "IA"}${audioManifest.audioVoice ? ` / ${audioManifest.audioVoice}` : ""}` :
                          audioManifest?.audioStatus === "generating" ? "Génération en cours..." :
                          audioManifest?.audioStatus === "failed" ? "Erreur de génération" :
                          "Non disponible"}
                      </Text>
                    </View>
                    {audioManifest?.audioStatus === "ready" ? (
                      <Pressable onPress={() => isAiPlaying ? stopServerAudio() : speakPage()}
                        style={[styles.ttsCard, { backgroundColor: isAiPlaying ? T.danger : T.ctGreen, minWidth: 72 }]}>
                        <Text style={[styles.ttsCardLabel, { color: "#fff" }]}>{isAiPlaying ? "Arrêter" : "Lire IA"}</Text>
                      </Pressable>
                    ) : audioManifest?.audioStatus !== "generating" ? (
                      <Pressable onPress={requestAndPlayAudio} disabled={audioGenerating}
                        style={[styles.ttsCard, { backgroundColor: audioGenerating ? T.surfaceMuted : T.accent, minWidth: 72 }]}>
                        {audioGenerating ? <ActivityIndicator size={14} color={T.textMuted} /> :
                          <Text style={[styles.ttsCardLabel, { color: "#fff" }]}>Générer</Text>}
                      </Pressable>
                    ) : null}
                  </View>
                </>
              )}

              {/* ── TTS Style ── */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Lecture audio (voix appareil)</Text>
              <Text style={[styles.settingsSubLabel, { color: T.textMuted }]}>Style vocal</Text>
              <View style={styles.ttsStyleRow}>
                {(Object.entries(TTS_STYLES) as [TtsStyle, typeof TTS_STYLES[TtsStyle]][]).map(([key, cfg]) => (
                  <Pressable key={key} onPress={() => setTtsStyle(key)}
                    style={[styles.ttsCard, { backgroundColor: ttsStyle === key ? T.ctGreen : T.surfaceMuted }]}>
                    <Text style={[styles.ttsCardLabel, { color: ttsStyle === key ? "#fff" : T.textSecondary }]}>{cfg.label}</Text>
                    <Text style={[styles.ttsCardDesc, { color: ttsStyle === key ? "rgba(255,255,255,0.7)" : T.textMuted }]}>{cfg.desc}</Text>
                  </Pressable>
                ))}
              </View>

              {/* ── TTS Voice ── */}
              {ttsVoices.length > 0 && (
                <>
                  <Text style={[styles.settingsSubLabel, { color: T.textMuted }]}>Voix</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.voiceScrollRow}>
                    <Pressable onPress={() => setTtsVoiceId("auto")}
                      style={[styles.voiceChip, { backgroundColor: ttsVoiceId === "auto" ? T.ctGreen : T.surfaceMuted, borderColor: ttsVoiceId === "auto" ? T.ctGreen : T.border }]}>
                      <Text style={[styles.voiceChipText, { color: ttsVoiceId === "auto" ? "#fff" : T.textSecondary, fontWeight: ttsVoiceId === "auto" ? "700" : "400" }]}>
                        Auto (meilleure)
                      </Text>
                    </Pressable>
                    {ttsVoices.map((v) => (
                      <Pressable key={v.identifier} onPress={() => setTtsVoiceId(v.identifier)}
                        style={[styles.voiceChip, { backgroundColor: ttsVoiceId === v.identifier ? T.ctGreen : T.surfaceMuted, borderColor: ttsVoiceId === v.identifier ? T.ctGreen : T.border }]}>
                        <Text style={[styles.voiceChipText, { color: ttsVoiceId === v.identifier ? "#fff" : T.textSecondary, fontWeight: ttsVoiceId === v.identifier ? "700" : "400" }]} numberOfLines={1}>
                          {v.name.replace(/^com\.\w+\./, "").replace(/_/g, " ")}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              )}

              {/* ── Auto-advance toggle ── */}
              <View style={styles.toggleRow}>
                <Text style={[styles.toggleLabel, { color: T.textSecondary }]}>Page suivante auto (TTS)</Text>
                <Pressable onPress={() => setTtsAutoAdvance(!ttsAutoAdvance)}
                  style={[styles.toggle, { backgroundColor: ttsAutoAdvance ? T.ctGreen : T.border }]}>
                  <Animated.View style={[styles.toggleThumb, ttsAutoAdvance && styles.toggleThumbOn]} />
                </Pressable>
              </View>

              <View style={{ height: 24 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── SEARCH MODAL ── */}
      <Modal visible={searchOpen} transparent animationType="fade" onRequestClose={() => setSearchOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSearchOpen(false)}>
          <Pressable style={[styles.searchSheet, { backgroundColor: T.surface }]} onPress={() => { }}>
            <View style={[styles.searchHeader, { borderBottomColor: T.border }]}>
              <Ionicons name="search" size={20} color={T.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: T.textPrimary }]}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Rechercher dans cette édition..."
                placeholderTextColor={T.textMuted}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
                autoFocus
              />
              <Pressable onPress={handleSearch} disabled={searching}
                style={[styles.searchBtn, { backgroundColor: T.ctGreen }, searching && { opacity: 0.5 }]}>
                {searching ? (
                  <ActivityIndicator size={14} color="#fff" />
                ) : (
                  <Text style={styles.searchBtnText}>Rechercher</Text>
                )}
              </Pressable>
              <Pressable onPress={() => setSearchOpen(false)} hitSlop={8} style={styles.searchClose}>
                <Ionicons name="close" size={20} color={T.textMuted} />
              </Pressable>
            </View>

            <View style={styles.searchBody}>
              {searching ? (
                <View style={styles.searchEmpty}>
                  <ActivityIndicator size="small" color={T.textMuted} />
                  <Text style={[styles.searchEmptyText, { color: T.textMuted }]}>Recherche en cours...</Text>
                </View>
              ) : searchDone && searchResults.length === 0 ? (
                <View style={styles.searchEmpty}>
                  <Text style={[styles.searchEmptyText, { color: T.textMuted }]}>Aucun résultat trouvé.</Text>
                </View>
              ) : searchResults.length > 0 ? (
                <FlatList
                  data={searchResults}
                  keyExtractor={(_, i) => String(i)}
                  style={{ maxHeight: 400 }}
                  ListHeaderComponent={
                    <Text style={[styles.searchCount, { color: T.textMuted }]}>
                      {searchResults.length} résultat{searchResults.length > 1 ? "s" : ""}
                    </Text>
                  }
                  renderItem={({ item }) => (
                    <Pressable onPress={() => goToSearchResult(item)} style={[styles.searchResultItem, { borderBottomColor: T.borderLight }]}>
                      <View style={[styles.searchResultBadge, { backgroundColor: T.ctGreen + "26" }]}>
                        <Text style={[styles.searchResultBadgeText, { color: T.ctGreen }]}>{item.pageNumber}</Text>
                      </View>
                      <View style={styles.searchResultBody}>
                        <Text style={[styles.searchResultPage, { color: T.textSecondary }]}>Page {item.pageNumber}</Text>
                        {renderHighlightedSnippet(item.snippet, searchQuery)}
                      </View>
                    </Pressable>
                  )}
                />
              ) : !searchDone ? (
                <View style={styles.searchEmpty}>
                  <Text style={[styles.searchEmptyText, { color: T.textMuted }]}>Saisissez un mot-clé pour lancer la recherche.</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── TOC MODAL ── */}
      <Modal visible={tocOpen} transparent animationType="slide" onRequestClose={() => setTocOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setTocOpen(false)}>
          <Pressable style={[styles.settingsSheet, { backgroundColor: T.surface }]} onPress={() => {}}>
            <View style={[styles.sheetHandle, { backgroundColor: T.border }]} />
            <View style={[styles.searchHeader, { borderBottomColor: T.border }]}>
              <Ionicons name="list" size={18} color={T.ctGreen} />
              <Text style={[styles.sectionTitle, { color: T.textPrimary, flex: 1, marginLeft: 8, marginBottom: 0 }]}>Table des matières</Text>
              <Pressable onPress={() => setTocOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={T.textMuted} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
              {editionToc?.primarySource === "heuristic" && (
                <View style={{ margin: 12, marginBottom: 4, padding: 10, backgroundColor: "#fffbeb", borderRadius: 8, borderWidth: 1, borderColor: "#fcd34d" }}>
                  <Text style={{ fontSize: 11, color: "#92400e" }}>Sommaire automatique. Lancez le traitement IA en administration pour un sommaire éditorial complet.</Text>
                </View>
              )}

              {editionToc?.coverEntry && (
                <View style={{ margin: 12, marginBottom: 4, borderRadius: 10, borderWidth: 1, borderColor: T.ctGreen + "40", overflow: "hidden" }}>
                  <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: T.ctGreen + "25", backgroundColor: T.ctGreen + "10", flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Ionicons name="star" size={12} color={T.ctGreen} />
                    <Text style={{ fontSize: 10, fontWeight: "800", color: T.ctGreen, letterSpacing: 1, textTransform: "uppercase" }}>À la une</Text>
                  </View>
                  <Pressable
                    onPress={() => { goToPage(editionToc.coverEntry!.pageNumber); setTocOpen(false); }}
                    style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12 }}>
                    <View style={[styles.searchResultBadge, { backgroundColor: T.ctGreen + "26" }]}>
                      <Text style={[styles.searchResultBadgeText, { color: T.ctGreen }]}>{editionToc.coverEntry.pageNumber}</Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: T.textPrimary }} numberOfLines={2}>{editionToc.coverEntry.title}</Text>
                  </Pressable>
                </View>
              )}

              {(() => {
                const DEFAULT_SECTION_ORDER = ["À la une", "Politique", "Actu", "Économie", "Société", "Sports", "International", "Culture", "Dossier", "Éditorial", "Opinion", "Tribune", "Spécial 20 Mai", "Focus", "Annonces", "Publicité"];
                const entries = editionToc?.entries ?? [];
                const sectionOrder = editionToc?.sectionOrder ?? [];
                const groups = new Map<string, typeof entries>();
                for (const e of entries) {
                  const sec = e.section || "Général";
                  if (!groups.has(sec)) groups.set(sec, []);
                  groups.get(sec)!.push(e);
                }
                const preferredOrder = sectionOrder.length ? sectionOrder : DEFAULT_SECTION_ORDER;
                const ordered = [...preferredOrder, ...Array.from(groups.keys()).filter(k => !preferredOrder.includes(k))];
                const sections = ordered.filter(k => groups.has(k));

                return sections.map((section) => {
                  const secEntries = groups.get(section)!;
                  const collapsed = tocSectionCollapsed[section] ?? false;
                  return (
                    <View key={section} style={{ marginHorizontal: 12, marginBottom: 8 }}>
                      <Pressable
                        onPress={() => setTocSectionCollapsed(prev => ({ ...prev, [section]: !prev[section] }))}
                        style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}>
                        <View style={{ flex: 1, height: 1, backgroundColor: T.border }} />
                        <Text style={{ fontSize: 10, fontWeight: "800", color: T.ctGreen, letterSpacing: 1, textTransform: "uppercase" }}>{section}</Text>
                        <Ionicons name={collapsed ? "chevron-down" : "chevron-up"} size={12} color={T.ctGreen} />
                        <View style={{ flex: 1, height: 1, backgroundColor: T.border }} />
                      </Pressable>
                      {!collapsed && secEntries.map((entry) => {
                        const pageLabel = entry.pageEnd && entry.pageEnd > entry.pageNumber ? `p. ${entry.pageNumber}–${entry.pageEnd}` : `p. ${entry.pageNumber}`;
                        const typeLabels: Record<string, string> = { dossier: "Dossier", interview: "Interview", breve: "Brève", annonce: "Annonce" };
                        const typeLabel = entry.contentType ? typeLabels[entry.contentType] : null;
                        return (
                          <Pressable
                            key={entry.id}
                            onPress={() => { goToPage(entry.pageNumber); setTocOpen(false); }}
                            style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.borderLight }}>
                            <View style={[styles.searchResultBadge, { backgroundColor: T.surfaceMuted }]}>
                              <Text style={[styles.searchResultBadgeText, { color: T.textMuted }]}>{entry.pageNumber}</Text>
                            </View>
                            <View style={{ flex: 1, minWidth: 0 }}>
                              {typeLabel ? (
                                <View style={{ alignSelf: "flex-start", backgroundColor: T.surfaceMuted, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginBottom: 3 }}>
                                  <Text style={{ fontSize: 9, fontWeight: "700", color: T.textMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>{typeLabel}</Text>
                                </View>
                              ) : null}
                              <Text style={{ fontSize: 13, fontWeight: entry.level === 1 ? "700" : "400", color: entry.level === 1 ? T.textPrimary : T.textSecondary }} numberOfLines={2}>{entry.title}</Text>
                              {entry.subtitle ? <Text style={{ fontSize: 11, color: T.textMuted, marginTop: 1 }} numberOfLines={1}>{entry.subtitle}</Text> : null}
                            </View>
                            <Text style={{ fontSize: 10, color: T.textMuted, fontVariant: ["tabular-nums"], marginTop: 2 }}>{pageLabel}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  );
                });
              })()}
              <View style={{ height: 24 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/* ================================================================== */
/*  STYLES                                                             */
/* ================================================================== */
const styles = StyleSheet.create({
  container: { flex: 1 },

  /* ── Header ── */
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    height: 56, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 10 },
  backPill: {
    flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
  },
  backPillText: { fontSize: 13, fontWeight: "600" },
  headerTitleBlock: { flex: 1 },
  headerTitle: { fontSize: 14, fontWeight: "700" },
  headerSubtitle: { fontSize: 11, marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerIconBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 18, borderWidth: 1 },
  headerSep: { width: 1, height: 18, marginHorizontal: 0 },

  /* ── Progress line ── */
  progressLine: { height: 2, width: "100%" },
  progressLineFill: { height: "100%" },

  /* ── Viewer ── */
  viewer: { flex: 1 },
  webview: { flex: 1, backgroundColor: "transparent" },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", paddingBottom: 60,
  },
  loadingText: {
    marginTop: 16, fontSize: 13, fontWeight: "600",
    fontFamily: Platform.OS === "ios" ? "System" : "sans-serif",
    letterSpacing: 0.5,
  },

  /* ── Download progress ── */
  dlProgressContainer: { marginTop: 16, width: 220, alignItems: "center" },
  dlProgressTrack: { width: "100%", height: 6, borderRadius: 3, overflow: "hidden" },
  dlProgressBar: { height: "100%", borderRadius: 3 },
  dlProgressText: { marginTop: 8, fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },

  /* ── Error / retry ── */
  retryBtn: { marginTop: 20, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  retryText: { fontSize: 14, fontWeight: "700", color: "#1f2937" },

  /* ── Footer ── */
  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 8,
  },
  footerNavBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  footerNavBtnDisabled: { opacity: 0.3 },
  footerCenter: { flexDirection: "row", alignItems: "center", gap: 10 },
  pageInputRow: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
    borderWidth: 1,
  },
  pageInputField: {
    width: 38, height: 28, fontSize: 14, fontWeight: "700", textAlign: "center", paddingVertical: 0,
  },
  pageSep: { fontSize: 13, opacity: 0.5 },
  pageTotal: { fontSize: 13, opacity: 0.5, fontVariant: ["tabular-nums"] },
  pagePercent: { fontSize: 11, fontWeight: "600" },

  /* ── Modal overlay ── */
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },

  /* ── Settings sheet ── */
  settingsSheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, maxHeight: "75%",
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 10, fontWeight: "800", letterSpacing: 1.5,
    textTransform: "uppercase", marginTop: 20, marginBottom: 10,
  },

  /* ── Zoom ── */
  zoomRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20 },
  zoomBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  zoomLabel: { fontSize: 18, fontWeight: "700", width: 60, textAlign: "center" },

  /* ── Reading Mode ── */
  modeRow: { flexDirection: "row", gap: 10 },
  modeCard: {
    flex: 1, alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1.5, gap: 4,
  },
  modeCardLabel: { fontSize: 12, fontWeight: "700" },
  modeCardDesc: { fontSize: 9 },

  /* ── Themes ── */
  themeRow: { flexDirection: "row", gap: 10, justifyContent: "space-between" },
  themeCard: {
    flex: 1, alignItems: "center", padding: 8, borderRadius: 12, borderWidth: 1.5,
  },
  themePreview: {
    width: "100%", aspectRatio: 3 / 4, borderRadius: 8, borderWidth: 1,
    alignItems: "center", justifyContent: "center", gap: 4, padding: 8,
  },
  themeLine: { height: 3, borderRadius: 1.5 },
  themeLabel: { marginTop: 6, fontSize: 11, fontWeight: "600" },
  themeCheck: { position: "absolute", top: 4, right: 4 },

  /* ── TTS styles ── */
  ttsStyleRow: { flexDirection: "row", gap: 8 },
  ttsCard: {
    flex: 1, alignItems: "center", padding: 10, borderRadius: 10,
  },
  ttsCardLabel: { fontSize: 12, fontWeight: "700" },
  ttsCardDesc: { fontSize: 9, marginTop: 2 },

  /* ── Toggle ── */
  toggleRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginTop: 16, paddingVertical: 8,
  },
  toggleLabel: { fontSize: 13 },
  toggle: {
    width: 44, height: 24, borderRadius: 12, justifyContent: "center", padding: 2,
  },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  toggleThumbOn: { transform: [{ translateX: 20 }] },

  /* ── Settings sub-labels ── */
  settingsSubLabel: {
    fontSize: 9, fontWeight: "700", letterSpacing: 1,
    textTransform: "uppercase", marginTop: 12, marginBottom: 6, opacity: 0.7,
  },

  /* ── Voice chips ── */
  voiceScrollRow: { marginBottom: 4 },
  voiceChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginRight: 6, borderWidth: 1,
  },
  voiceChipText: { fontSize: 11 },

  /* ── Offline pin button ── */
  offlineBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1,
  },
  offlineBtnText: { fontSize: 12, fontWeight: "600" },

  /* ── Search modal ── */
  searchSheet: {
    borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "80%", overflow: "hidden",
  },
  searchHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
  },
  searchInput: { flex: 1, height: 36, fontSize: 14 },
  searchBtn: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16,
  },
  searchBtnText: { fontSize: 12, fontWeight: "700", color: "#fff" },
  searchClose: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  searchBody: { paddingBottom: 32 },
  searchEmpty: { alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
  searchEmptyText: { fontSize: 13 },
  searchCount: {
    fontSize: 10, fontWeight: "800", letterSpacing: 1.2,
    textTransform: "uppercase", paddingHorizontal: 16, paddingVertical: 8,
  },
  searchResultItem: {
    flexDirection: "row", alignItems: "flex-start", gap: 10,
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
  },
  searchResultBadge: {
    width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center",
  },
  searchResultBadgeText: { fontSize: 10, fontWeight: "700" },
  searchResultBody: { flex: 1 },
  searchResultPage: { fontSize: 12, fontWeight: "600" },
  searchResultSnippet: { fontSize: 11, lineHeight: 16, marginTop: 2 },
  searchHighlight: { backgroundColor: "rgba(216,177,91,0.4)", borderRadius: 2 },
});

