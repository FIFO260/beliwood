"use client";

// ============================================================
// components/fx/StirCanvas.tsx — „rozvírenie" fotky kurzorom (WebGL)
// ============================================================
// Inšpirácia: vandanar.design („move over the picture to stir the
// water"). Kurzor nad fotkou ju jemne zvlní, ako keď prejdeš prstom
// po hladine; keď sa kurzor zastaví, obraz sa do ~1 s upokojí.
//
// AKO TO FUNGUJE
//  - Pod plátnom (canvas) stále leží obyčajná fotka (<img> z next/image).
//    Je to „pravda": funguje bez JS, bez WebGL, pre vyhľadávače aj
//    čítačky. Plátno ju len prekryje rovnakým obrázkom, ktorý vie zvlniť.
//  - Pohyb kurzora si pamätáme ako krátku stopu 12 bodov (poloha +
//    rýchlosť + vek). Shader (program bežiaci na grafickej karte) pre
//    každý pixel spočíta, ako ho body stopy posunú: blízko bodu viac,
//    ďalej menej (exp(-vzdialenosť²)), staršie body slabšie.
//  - Kreslí sa LEN počas pohybu. Keď stopa vyprchá, nakreslí sa
//    posledný čistý snímok a slučka sa zastaví → v pokoji 0 % výkonu.
//
// REŽIMY
//  - mode="image": deformuje fotku (textúra sa načíta z img.currentSrc —
//    to je adresa /_next/image na našej doméne, takže netreba CORS).
//  - mode="field": fotka nie je (zástupná plocha, pozadie kontaktu) →
//    kreslí abstraktné vlasové línie ako kresbu dreva vo farbe diela.
//    Nie je to imitácia fotky: sú to zjavne grafické čiary.
//
// KEDY SA ZAPNE: len profil "full" + jemný ukazovateľ (myš). Na
// dotyku, v lite/reduced a pri vypnutom Motion sa nič nevytvorí —
// ostane statická fotka. Pozastaví sa aj mimo obrazovky a v skrytej karte.
// ============================================================

import { useEffect, useRef } from "react";
import { useMotion } from "./MotionProvider";

const TRAIL = 12; // počet bodov stopy (musí sedieť s shaderom)
const LIFE = 1.1; // za koľko sekúnd bod stopy úplne vyprchá

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// Spoločná časť: posun súradnice podľa stopy kurzora.
//   uP[i].xy  = poloha bodu stopy (0..1), uP[i].zw = jeho rýchlosť
//   uAge[i]   = vek bodu v sekundách (starší bod pôsobí slabšie)
//   uAspect   = šírka / výška plátna (aby bol dosah kruh, nie elipsa)
//   fall      = exp(-vzdialenosť²) * exp(-vek) → blízko a čerstvo = silno
//   prvý riadok „off +=" = ťah v smere pohybu, druhý = jemný vír
//
// POZOR: zdrojový kód shadera musí byť LEN v ASCII (aj komentáre!).
// GLSL ES 1.0 iné znaky nepovoľuje a prehliadač (ANGLE) shader
// odmietne skompilovať — presne to sa stalo s pôvodnými slovenskými
// komentármi s mäkčeňmi. Preto sú komentáre vnútri shadera anglicky.
const DISPLACE = `
uniform vec4 uP[${TRAIL}];
uniform float uAge[${TRAIL}];
uniform float uAspect;
vec2 stir(vec2 uv) {
  vec2 off = vec2(0.0);
  for (int i = 0; i < ${TRAIL}; i++) {
    vec2 d = uv - uP[i].xy;
    d.x *= uAspect;
    float fall = exp(-dot(d, d) / 0.018) * exp(-uAge[i] * 3.2);
    vec2 v = uP[i].zw;
    off += v * fall * 0.9;
    off += vec2(-d.y, d.x) * fall * length(v) * 3.0;
  }
  return uv - off;
}`;

const FRAG_IMAGE = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uCover; // object-fit: cover scale
${DISPLACE}
void main() {
  vec2 uv = stir(vUv);
  vec2 c = (uv - 0.5) * uCover + 0.5;
  // tiny red-channel offset on strong motion = liquid feel
  vec2 shift = (uv - vUv) * 0.25;
  float r = texture2D(uTex, c + shift).r;
  vec4 base = texture2D(uTex, c);
  gl_FragColor = vec4(r, base.g, base.b, 1.0);
}`;

const FRAG_FIELD = `
precision mediump float;
varying vec2 vUv;
uniform vec3 uTone;
uniform float uAlpha;
${DISPLACE}
void main() {
  vec2 uv = stir(vUv);
  // long wavy lines like growth rings on a board
  float y = uv.y + 0.05 * sin(uv.x * 3.1 + uv.y * 1.7) + 0.025 * sin(uv.x * 9.3);
  float w = abs(fract(y * 26.0) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.06, w);
  gl_FragColor = vec4(uTone, line * uAlpha);
}`;

interface Props {
  mode: "image" | "field";
  /** pre mode="image": funkcia, ktorá vráti fotku pod plátnom */
  getImage?: () => HTMLImageElement | null;
  /** pre mode="field": CSS premenná farby (napr. "--accent") */
  toneVar?: string;
  /** priehľadnosť línií v režime field (0..1) */
  alpha?: number;
  className?: string;
}

/** hex/rgb z CSS premennej → [r, g, b] v rozsahu 0..1 */
function cssColor(el: Element, varName: string): [number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = `var(${varName})`;
  el.appendChild(probe);
  const m = getComputedStyle(probe).color.match(/[\d.]+/g) ?? ["165", "95", "45"];
  probe.remove();
  return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
}

/**
 * Má prehliadač WebGL? Zistí sa raz na stránku (dočasné plátno, potom
 * sa kontext hneď uvoľní). try/catch: niektoré prehliadače pri
 * vypnutom WebGL namiesto null hodia výnimku. Bez WebGL ostane tichá
 * statická fotka — žiadna chyba v konzole (Filip 2026-12-01).
 */
let webglSupport: boolean | null = null;
/** pri vývoji vypíšeme zlyhanie shadera najviac raz (nie pri každej fotke) */
let shaderDebugLogged = false;
function hasWebGL(): boolean {
  if (webglSupport !== null) return webglSupport;
  try {
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("webgl");
    webglSupport = !!ctx;
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

function compile(gl: WebGLRenderingContext, vs: string, fs: string) {
  const make = (type: number, src: string) => {
    const kind = type === gl.VERTEX_SHADER ? "vertex" : "fragment";
    // Poistka pri vývoji: znak mimo ASCII v shaderi = istá chyba kompilácie
    if (process.env.NODE_ENV === "development" && /[^\x00-\x7F]/.test(src)) {
      console.debug(`StirCanvas: ${kind} shader obsahuje znak mimo ASCII — GLSL ho odmietne.`);
    }
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      // getShaderInfoLog = presná správa kompilátora (riadok a dôvod)
      throw new Error(`${kind} shader: ${gl.getShaderInfoLog(s) || "neznáma chyba"}`);
    }
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`link: ${gl.getProgramInfoLog(p) || "neznáma chyba"}`);
  }
  return p;
}

export default function StirCanvas({ mode, getImage, toneVar = "--accent", alpha = 0.22, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { profile } = useMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    // Podmienky z DESIGN.md: plný profil a myš. Inak nič (statická fotka).
    if (profile !== "full" || !window.matchMedia("(pointer: fine)").matches) return;

    if (!hasWebGL()) return; // bez WebGL ostane fotka — ticho, bez chyby
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false, alpha: true });
    } catch {
      gl = null;
    }
    // Stratený kontext (napr. z predošlého behu efektu) sa nedá použiť:
    // createShader by vrátil null → „vertex shader: neznáma chyba".
    if (!gl || gl.isContextLost()) return;

    let program: WebGLProgram;
    try {
      program = compile(gl, VERT, mode === "image" ? FRAG_IMAGE : FRAG_FIELD);
    } catch (e) {
      // Shader sa nepodaril (niektoré prehliadače vrátia aj prázdny log)
      // → „bez vírenia": ticho ostane statická fotka. Pri vývoji len
      // JEDNA nenápadná správa console.debug (nie warn/error).
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (process.env.NODE_ENV === "development" && !shaderDebugLogged) {
        shaderDebugLogged = true;
        console.debug("StirCanvas: shader sa nepodaril, vírenie vypnuté —", e instanceof Error ? e.message : e);
      }
      return;
    }
    gl.useProgram(program);

    // dva trojuholníky cez celé plátno
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uP = gl.getUniformLocation(program, "uP");
    const uAge = gl.getUniformLocation(program, "uAge");
    const uAspect = gl.getUniformLocation(program, "uAspect");
    const uCover = gl.getUniformLocation(program, "uCover");

    // ── stopa kurzora ─────────────────────────────────────────
    const pts = new Float32Array(TRAIL * 4);
    const born = new Float64Array(TRAIL).fill(-1e9); // čas vzniku bodu
    const ages = new Float32Array(TRAIL);
    let head = 0;
    let last: { x: number; y: number; t: number } | null = null;

    // ── textúra fotky (mode="image") ──────────────────────────
    let texReady = mode === "field";
    let imgW = 1;
    let imgH = 1;
    let detachSourceLoad = () => {};
    if (mode === "image") {
      const source = getImage?.();
      if (!source) return;
      const tex = gl.createTexture();
      const img = new Image();
      img.decoding = "async";
      // Fotka pod plátnom sa môže ešte načítavať (lazy loading) → vtedy
      // currentSrc ešte nie je známe. Počkáme na jej „load".
      const startTexture = () => {
        const url = source.currentSrc || source.src;
        if (url) img.src = url;
      };
      if (source.complete && source.naturalWidth > 0) startTexture();
      else {
        source.addEventListener("load", startTexture, { once: true });
        detachSourceLoad = () => source.removeEventListener("load", startTexture);
      }
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        imgW = img.naturalWidth;
        imgH = img.naturalHeight;
        texReady = true;
        requestFrame();
      };
    } else {
      const [r, g, b] = cssColor(host, toneVar);
      gl.uniform3f(gl.getUniformLocation(program, "uTone"), r, g, b);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), alpha);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    // ── veľkosť plátna (ostrosť max. 1,5× kvôli výkonu) ───────
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const { width, height } = host.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      requestFrame();
    };

    // ── kreslenie ─────────────────────────────────────────────
    let raf = 0;
    let visible = true;
    const draw = () => {
      raf = 0;
      if (!texReady) return;
      const now = performance.now() / 1000;
      let alive = false;
      for (let i = 0; i < TRAIL; i++) {
        ages[i] = now - born[i];
        if (ages[i] < LIFE) alive = true;
      }
      const aspect = canvas.width / canvas.height;
      gl.uniform4fv(uP, pts);
      gl.uniform1fv(uAge, ages);
      gl.uniform1f(uAspect, aspect);
      if (uCover) {
        // object-fit: cover — orež tej strany, ktorá prečnieva
        const ia = imgW / imgH;
        gl.uniform2f(uCover, aspect > ia ? 1 : aspect / ia, aspect > ia ? ia / aspect : 1);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      canvas.style.opacity = "1";
      if (alive && visible) requestFrame();
    };
    const requestFrame = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height; // WebGL má y hore
      const t = performance.now() / 1000;
      if (last) {
        const dt = Math.max(t - last.t, 1 / 120);
        // rýchlosť v „šírkach plátna za sekundu", orezaná, aby prudké
        // trhnutie myšou obraz neroztrhlo
        const vx = Math.max(-1, Math.min(1, ((x - last.x) / dt) * 0.02));
        const vy = Math.max(-1, Math.min(1, ((y - last.y) / dt) * 0.02));
        pts.set([x, y, vx, vy], head * 4);
        born[head] = t;
        head = (head + 1) % TRAIL;
      }
      last = { x, y, t };
      requestFrame();
    };
    const onLeave = () => {
      last = null;
    };

    // mimo obrazovky / skrytá karta → nekresliť
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestFrame();
    });
    io.observe(host);
    const onVis = () => {
      visible = !document.hidden;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      canvas.style.opacity = "0"; // ukáž fotku pod plátnom
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      detachSourceLoad();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.style.opacity = "0";
      // OPRAVA 2026-12-01: kontext tu NEZNIČÍME (loseContext). React pri
      // vývoji spúšťa efekt dvakrát a pri zmene profilu znova — to isté
      // plátno by potom vrátilo zničený kontext a každý shader by zlyhal
      // s prázdnym logom. Kontext uvoľní prehliadač spolu s plátnom.
    };
  }, [profile, mode, getImage, toneVar, alpha]);

  // Plátno je neviditeľné (opacity 0), kým nenakreslí prvý snímok —
  // dovtedy je vidieť obyčajnú fotku. aria-hidden: je to len efekt.
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full opacity-0 ${className}`}
    />
  );
}
