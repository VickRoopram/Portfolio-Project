/* global IntersectionObserver, AudioContext */
/* Homepage (version-03): the dithered sea, the Contact pocket, the play tiles and section behaviour. Copy rules: docs/BRAND.md. */
{
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const D = 83,
    $ = (s) => document.querySelector(s);

  /* menu */
  const lw = $('#lw'),
    tog = $('#tog');
  tog.addEventListener('click', () => {
    const o = !lw.classList.contains('open');
    lw.classList.toggle('open', o);
    tog.setAttribute('aria-expanded', o);
  });
  lw.querySelector('.panel').addEventListener('click', () => {
    lw.classList.remove('open');
    tog.setAttribute('aria-expanded', 'false');
  });

  /* title: words glitch in, filling from dither to ink */
  const words = [
    ['Designer', 0],
    ['who', 0],
    ['makes', 0],
    ['<br>', 0],
    ['the', 0],
    ['complex', 0],
    ['obvious', 1],
  ];
  let wi = 0;
  $('#title').innerHTML = words
    .map(([w, it]) =>
      w === '<br>'
        ? '<br>'
        : `<span class="wd" aria-hidden="true"><span class="t" style="--at:${350 + wi++ * D * 2}ms">${it ? '<em>' + w + '</em>' : w}</span></span>`,
    )
    .join(' ');

  /* ordered dither */
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const PAL = [
    [245, 243, 238],
    [196, 235, 236],
    [95, 199, 210],
    [15, 140, 159],
  ];
  const bay = (x, y) => B[(y & 3) * 4 + (x & 3)];
  const tone = (v, x, y) => {
    const s = Math.max(0, Math.min(2.999, v * 3));
    const lo = Math.floor(s);
    return PAL[lo + (s - lo > bay(x, y) ? 1 : 0)];
  };

  /* hero and footer: a sea of dithered teal data. In the hero it holds an oval of open space around the copy, with drifting pulses and empty patches. The cursor, a swipe or a scroll tears through it to a project preview; each new stroke or scroll switches project with a dither dissolve. Falls back to the stepped dither if WebGL2 is missing */
  const hero = $('.hero'),
    cv = $('#tide'),
    ft = $('#ftide'),
    copyEl = $('.copy');
  let open = 0;
  const onScroll = () => {
    const r = hero.getBoundingClientRect();
    open = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;
uniform vec2 R,C,E;uniform float T,O,PX,M,IA,IB,MX,TA;uniform vec4 B[24];uniform int N;uniform sampler2D IMA,IMB;out vec4 o;
const vec3 PAL[8]=vec3[8](vec3(.961,.953,.933),vec3(.886,.957,.957),vec3(.769,.922,.925),vec3(.596,.867,.886),vec3(.373,.780,.824),vec3(.165,.663,.729),vec3(.059,.549,.624),vec3(.039,.408,.471));
const float TH[8]=float[8](0.,.05,.13,.22,.37,.55,.71,1.);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h1(float x){return fract(sin(x*91.345)*47453.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float bay(vec2 c){int x=int(mod(c.x,4.)),y=int(mod(c.y,4.));const float b[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (b[y*4+x]+.5)/16.;}
int lvl(float s,vec2 c){s=clamp(s,0.,.999);int k=0;for(int i=0;i<7;i++){if(s>=TH[i])k=i;}
 float loc=(s-TH[k])/(TH[k+1]-TH[k]);float t=clamp(bay(c)*.7+h(c*1.31)*.3,0.,1.);return loc>t?k+1:k;}
vec3 img(sampler2D s,float ia,vec2 uv){vec2 t=vec2(uv.x,1.-uv.y);float ca=R.x/R.y;if(ca>ia)t.y=(t.y-.5)*ia/ca+.5;else t.x=(t.x-.5)*ca/ia+.5;return texture(s,t).rgb;}
float ad(float a,float b){float d=mod(a-b+3.14159,6.28318)-3.14159;return d;}
void main(){
 vec2 fc=gl_FragCoord.xy;vec2 uv=fc/R;float yy=1.-uv.y;vec2 cell=floor(fc/PX);
 float n1=vn(vec2(uv.x*6.,yy*3.5)+vec2(T*.07,-T*.05)),n2=vn(cell*.09+vec2(T*.15,T*.1)),n3=vn(cell*.33-T*.2);
 float S;
 if(M<.5){
  vec2 q=(fc-C)/(E*(1.+O*1.7));float d=length(q);float th=atan(q.y,q.x);
  float r=1.+.05*sin(3.*th+T*.45)+.035*sin(5.*th-T*.7)+(vn(vec2(th*1.6+10.,T*.22))-.5)*.24;
  for(int k=0;k<4;k++){float fk=float(k);float cyc=T/(3.1+fk*.9)+fk*.37;float id=floor(cyc),ph=fract(cyc);
   float ang=h1(id*7.+fk*13.)*6.28318-3.14159;float amp=pow(sin(ph*3.14159),2.)*(k<2?.34:-.22);float da=ad(th,ang);r+=amp*exp(-da*da/(.06+.1*h1(id+fk)));}
  S=(d-r)*1.3+.06;
 }else{float w=sin(uv.x*6.2+T*.5)*.034+sin(uv.x*13.-T*.38+yy*4.)*.016;S=(yy-(O+w*.6))*6.5+.22;}
 S+=(n1-.5)*.7+(n2-.5)*.35+(n3-.5)*.12;
 float hole=smoothstep(.52,.74,vn(cell*.035+vec2(T*.04,-T*.03)));S-=hole*.8*smoothstep(.05,.5,S);
 S*=.82+.36*vn(uv*2.3+T*.09);
 float tk=floor(T*3.);if(h(cell+tk)>.982&&S>-.25)S+=(h(cell*1.7+tk)-.35)*.55;
 vec3 col=PAL[lvl(S,cell)];
 float pm=0.;for(int i=0;i<24;i++){if(i>=N)break;vec4 b=B[i];vec2 dd=fc-b.xy;pm+=b.w*b.z*b.z/(dot(dd,dd)+1.);}
 float tv=pm+(bay(cell+3.)-.5)*.8+(h(cell+7.)-.5)*.45;
 if(tv>.72){vec3 tc=PAL[0];
  if(tv>1.05){bool useB=(bay(cell+9.)*.7+h(cell*.7)*.3)<MX;float ia=useB?IB:IA;
   if(ia>0.){vec3 im=useB?img(IMB,IB,uv):img(IMA,IA,uv);float lum=dot(im,vec3(.299,.587,.114));tc=PAL[lvl(.04+pow(1.-lum,1.15)*.62,cell)];}}
  col=mix(col,tc,TA);}
 o=vec4(col,1.);}`;
  const PREV = [
    'assets/img/gd-pu1.jpg',
    'assets/img/ux-pop1.jpg',
    'assets/img/ux-fleet-cover.jpg',
    'assets/img/gd-kal1.jpg',
  ];
  function sea(canvas, mode) {
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) return null;
    const sh = (t, s) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
      return x;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const bf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const lp = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(lp);
    gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const u = {};
    'R C E T O PX M IA IB MX TA B N IMA IMB'.split(' ').forEach((k) => (u[k] = U(k)));
    gl.uniform1i(u.IMA, 0);
    gl.uniform1i(u.IMB, 1);
    const tex = [];
    let cur = mode ? 1 : 0,
      prev = cur,
      mx = 1,
      ta = 0;
    PREV.forEach((src, i) => {
      const im = new Image();
      im.onload = () => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          tex[i] = { t, a: im.naturalWidth / im.naturalHeight };
        } catch (e) {}
      };
      im.src = src;
    });
    let dpr = 1,
      vis = false,
      t0 = performance.now(),
      lastMove = 0,
      lastWheel = 0,
      arc = null;
    const drops = [];
    const lead = { x: -999, y: -999, tx: -999, ty: -999, s: 0 };
    const footEdge = () => 1 - Math.min(0.45, 150 / Math.max(1, canvas.clientHeight));
    let cx = 0,
      cy = 0,
      ex = 1,
      ey = 1;
    const fit = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (!mode) {
        const r = canvas.getBoundingClientRect(),
          c = copyEl.getBoundingClientRect();
        cx = (c.left + c.width / 2 - r.left) * dpr;
        cy = (r.height - (c.top + c.height * 0.47 - r.top)) * dpr;
        ex = Math.min(r.width * 0.49, Math.max(c.width * 0.5 + 90, r.width * 0.36)) * dpr;
        ey = Math.min(r.height * 0.47, c.height * 0.5 + 110) * dpr;
      }
    };
    const next = () => {
      if (performance.now() - lastSwitch < 350) return;
      lastSwitch = performance.now();
      prev = cur;
      cur = (cur + 1) % PREV.length;
      mx = 0;
    };
    let lastSwitch = 0;
    const host = mode ? canvas.parentElement : canvas.closest('.stk');
    const addAt = (x, y) => {
      const last = drops[drops.length - 1];
      if (!last) {
        drops.push({ x, y, r: 52 * dpr, s: 0.9 });
        return;
      }
      const dist = Math.hypot(last.x - x, last.y - y),
        step = 14 * dpr;
      if (dist > step) {
        const k = Math.min(8, Math.floor(dist / step));
        for (let j = 1; j <= k; j++) {
          const q = j / k;
          drops.push({
            x: last.x + (x - last.x) * q,
            y: last.y + (y - last.y) * q,
            r: (44 + Math.random() * 16) * dpr,
            s: 0.9,
          });
        }
      }
      while (drops.length > 22) drops.shift();
    };
    host.addEventListener(
      'pointermove',
      (e) => {
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) * dpr,
          y = (r.height - (e.clientY - r.top)) * dpr;
        const now = performance.now();
        if (now - lastMove > 700) {
          next();
          lead.x = x;
          lead.y = y;
          drops.length = 0;
        }
        lastMove = now;
        lead.tx = x;
        lead.ty = y;
        lead.s = 1;
        addAt(x, y);
      },
      { passive: true },
    );
    host.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType !== 'mouse') {
          next();
        }
      },
      { passive: true },
    );
    host.addEventListener('pointerleave', () => {
      lead.s = 0;
    });
    /* a scroll or swipe tears an arc along the oval and switches project */
    const onWheel = () => {
      if (!vis) return;
      const now = performance.now();
      if (now - lastWheel > 450) {
        next();
        const a = Math.random() * 6.283,
          dir = Math.random() < 0.5 ? -1 : 1;
        arc = { a, dir, i: 0 };
      }
      lastWheel = now;
    };
    addEventListener('wheel', onWheel, { passive: true });
    addEventListener('touchmove', onWheel, { passive: true });
    const arr = new Float32Array(24 * 4);
    function draw(now) {
      const t = rm.matches ? 0 : (now - t0) / 1000;
      if (!rm.matches) {
        lead.x += (lead.tx - lead.x) * 0.14;
        lead.y += (lead.ty - lead.y) * 0.14;
        if (now - lastMove > 600) lead.s *= 0.95;
        if (arc && arc.i < 18 && now - lastWheel < 500) {
          const k = 1 + open * 1.7,
            ang = arc.a + arc.dir * arc.i * 0.11,
            rr = 1.04;
          const x = mode ? canvas.width * (0.2 + arc.i * 0.035) : cx + Math.cos(ang) * ex * k * rr,
            y = mode ? canvas.height * (1 - footEdge() + 0.04) : cy + Math.sin(ang) * ey * k * rr;
          drops.push({ x, y, r: (56 + Math.random() * 20) * dpr, s: 1 });
          arc.i++;
          while (drops.length > 22) drops.shift();
        }
        for (const d of drops) {
          d.s *= 0.962;
          d.r *= 0.997;
        }
        while (drops.length && drops[0].s < 0.05) drops.shift();
        mx = Math.min(1, mx + 0.045);
      } else mx = 1;
      ta += ((drops.length || lead.s > 0.1 ? 1 : 0) - ta) * 0.08;
      let n = 0;
      const put = (x, y, r, s) => {
        if (n < 24) {
          arr.set([x, y, r, s], n * 4);
          n++;
        }
      };
      if (lead.s > 0.05) put(lead.x, lead.y, 70 * dpr, lead.s);
      drops.forEach((d) => put(d.x, d.y, d.r, d.s));
      const A = tex[prev],
        Bt = tex[cur];
      gl.activeTexture(gl.TEXTURE0);
      if (A) gl.bindTexture(gl.TEXTURE_2D, A.t);
      gl.activeTexture(gl.TEXTURE1);
      if (Bt) gl.bindTexture(gl.TEXTURE_2D, Bt.t);
      gl.uniform2f(u.R, canvas.width, canvas.height);
      gl.uniform2f(u.C, cx, cy);
      gl.uniform2f(u.E, ex, ey);
      gl.uniform1f(u.T, t);
      gl.uniform1f(u.O, mode ? footEdge() : open);
      gl.uniform1f(u.PX, Math.max(3, Math.round(4 * dpr)));
      gl.uniform1f(u.M, mode);
      gl.uniform1f(u.IA, A ? A.a : 0);
      gl.uniform1f(u.IB, Bt ? Bt.a : 0);
      gl.uniform1f(u.MX, mx);
      gl.uniform1f(u.TA, ta);
      gl.uniform4fv(u.B, arr);
      gl.uniform1i(u.N, n);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop(now) {
      if (vis || rm.matches) draw(now);
      if (!rm.matches) requestAnimationFrame(loop);
    }
    new ResizeObserver(() => {
      fit();
      if (rm.matches) draw(0);
    }).observe(canvas);
    new IntersectionObserver((es) =>
      es.forEach((e) => {
        vis = e.isIntersecting;
      }),
    ).observe(canvas);
    fit();
    requestAnimationFrame(loop);
    rm.addEventListener('change', () => {
      if (!rm.matches) requestAnimationFrame(loop);
      else draw(0);
    });
    addEventListener(
      'scroll',
      () => {
        if (rm.matches) draw(0);
      },
      { passive: true },
    );
    return true;
  }
  let ok = false;
  try {
    ok = !!sea(cv, 0) && !!sea(ft, 1);
  } catch (err) {
    console.warn(err);
    ok = false;
  }

  /* dither that orbits the Contact button */
  {
    const hc = $('#halo');
    if (hc) {
      const g2 = hc.getContext('2d');
      let hl = 0;
      const t0 = performance.now();
      const hh = (x, y) => {
        let r = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return r - Math.floor(r);
      };
      function halo(now) {
        const px = 3,
          w = Math.ceil(hc.clientWidth / px),
          h = Math.ceil(hc.clientHeight / px);
        if (hc.width !== w) {
          hc.width = w;
          hc.height = h;
        }
        if (rm.matches || now - hl >= 33) {
          hl = now;
          const t = rm.matches ? 0 : (now - t0) / 1000,
            im = g2.createImageData(w, h),
            d = im.data;
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const i4 = (y * w + x) * 4;
              const qx = (x - w / 2) / (w * 0.4),
                qy = (y - h / 2) / (h * 0.36),
                dd = Math.hypot(qx, qy),
                th = Math.atan2(qy, qx);
              const r =
                0.78 +
                0.07 * Math.sin(3 * th + t * 1.3) +
                0.05 * Math.sin(5 * th - t * 1.9) +
                0.04 * Math.sin(2 * th + t * 0.7);
              const bd = B[(y & 3) * 4 + (x & 3)],
                nz = hh(x, y);
              if (dd < r) {
                d[i4] = 245;
                d[i4 + 1] = 243;
                d[i4 + 2] = 238;
                d[i4 + 3] = 255;
                continue;
              }
              const e = (dd - r) / 0.34;
              if (e < 1 && 1 - e > (bd * 0.6 + nz * 0.4) * 0.9) {
                d[i4] = 245;
                d[i4 + 1] = 243;
                d[i4 + 2] = 238;
                d[i4 + 3] = 255;
                continue;
              }
              d[i4 + 3] = 0;
            }
          g2.putImageData(im, 0, 0);
        }
        if (!rm.matches) requestAnimationFrame(halo);
      }
      requestAnimationFrame(halo);
      rm.addEventListener('change', () => requestAnimationFrame(halo));
    }
  }
  if (!ok) {
    /* fallback: stepped dither, no liquid */
    const g = cv.getContext('2d'),
      fg = ft.getContext('2d');
    let last = 0,
      t0 = performance.now();
    const size = (c, px) => {
      c.width = Math.ceil(c.clientWidth / px);
      c.height = Math.ceil(c.clientHeight / px);
    };
    function tide(c, ctx, t, o, mode) {
      const w = c.width,
        h = c.height;
      if (!w || !h) return;
      const im = ctx.createImageData(w, h),
        d = im.data;
      const f = t / D;
      for (let y = 0; y < h; y++) {
        const yy = y / h;
        for (let x = 0; x < w; x++) {
          const xx = x / w;
          const wave = Math.sin(xx * 7 + f * 0.18) * 0.035 + Math.sin(xx * 17 - f * 0.11) * 0.015;
          let v;
          if (mode === 'hero') {
            const top = 0.17 - o * 0.3 + wave,
              bot = 0.86 + o * 0.3 - wave;
            v = yy < top ? (top - yy) * 6 : yy > bot ? (yy - bot) * 6.5 : 0;
          } else {
            const bot = 0.62 + wave;
            v = yy > bot ? (yy - bot) * 4.2 : 0;
          }
          const c2 = tone(v, x, y),
            i = (y * w + x) * 4;
          d[i] = c2[0];
          d[i + 1] = c2[1];
          d[i + 2] = c2[2];
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(im, 0, 0);
    }
    const rs = () => {
      size(cv, 5);
      size(ft, 5);
      last = -1e9;
    };
    addEventListener('resize', rs);
    rs();
    (function lp(t) {
      if (t - last >= D) {
        last = t;
        tide(cv, g, rm.matches ? 0 : t - t0, open, 'hero');
        tide(ft, fg, rm.matches ? 0 : t - t0, 0, 'foot');
      }
      if (!rm.matches) requestAnimationFrame(lp);
    })(0);
  }

  /* card frames: static dither, glitch for three drawings on hover */
  function frameDraw(c, shift) {
    const px = 4;
    c.width = Math.ceil(c.clientWidth / px);
    c.height = Math.ceil(c.clientHeight / px);
    const w = c.width,
      h = c.height,
      ctx = c.getContext('2d');
    if (!w || !h) return;
    const im = ctx.createImageData(w, h),
      d = im.data,
      s = +c.dataset.seed;
    for (let y = 0; y < h; y++) {
      const off = shift && (y + s * 3) % 9 < 2 ? shift * (y % 2 ? 1 : -1) : 0;
      for (let x = 0; x < w; x++) {
        const xx = (x + off) / w,
          yy = y / h;
        const v = 0.15 + 0.55 * (xx * 0.6 + yy * 0.4) + Math.sin(xx * 6 + s) * 0.12 + Math.sin(yy * 5 + s * 0.7) * 0.1;
        const c2 = tone(Math.max(0, Math.min(1, v - 0.1)), x, y),
          i = (y * w + x) * 4;
        d[i] = c2[0];
        d[i + 1] = c2[1];
        d[i + 2] = c2[2];
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  }
  const dz = [...document.querySelectorAll('canvas.dz')];
  const ro = new ResizeObserver(() => dz.forEach((c) => frameDraw(c, 0)));
  dz.forEach((c) => ro.observe(c));
  dz.forEach((c) => {
    const host = c.closest('.card');
    if (!host) return;
    host.addEventListener('mouseenter', () => {
      if (rm.matches) return;
      [6, -4, 2, 0].forEach((s, i) => setTimeout(() => frameDraw(c, s), i * D));
    });
  });

  /* play tiles */
  const mark =
    '<svg class="mk" viewBox="0 0 98 101"><path d="M.6 6.7 0 100.4l92.8.6 4.6-7.4-87.4-.6L10.7 0Z" fill="currentColor"/><g class="eye"><path d="M46.1 45.2H29.7v20h16.4Z" fill="currentColor"/><path d="M46.1 15.1H29.7v20h16.4Z" fill="currentColor"/></g><path d="M55.5 10.1V5.1h32.9v70.2H55.5v-10h16.4V15.1H55.5Z" fill="currentColor"/></svg>';
  $('#play').innerHTML = [
    `<div class="tile l"><canvas id="rip" aria-label="Dither ripple: move or tap to make waves"></canvas><span class="lab">Make a ripple</span></div>`,
    `<div class="tile">${mark}<span class="lab">The :] blinks</span></div>`,
    `<div class="tile l"><div class="keys" id="keys">${'<button type="button" aria-label="Synth key"></button>'.repeat(8)}</div><span class="lab">Synth, play a key</span></div>`,
    `<div class="tile y"><div class="yoh"><span>Yoh!</span></div><span class="lab">Yoh! in motion</span></div>`,
    `<div class="tile c" style="background:#3c4cb1"><img class="px" src="assets/img/gd-rg1.jpg" alt="Retro Grade pixel art"><span class="lab" style="background:rgba(0,0,0,.45);padding:2px 6px;border-radius:4px;color:#fff">Every pixel by hand</span></div>`,
    `<div class="tile l"><div class="knob" id="knob" role="slider" tabindex="0" aria-label="Knob" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40"></div><span class="lab">Drag the knob</span></div>`,
  ].join('');
  let ac;
  const notes = [261.6, 293.7, 329.6, 349.2, 392, 440, 493.9, 523.3];
  $('#keys').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = [...b.parentNode.children].indexOf(b);
    b.classList.add('on');
    setTimeout(() => b.classList.remove('on'), D * 2);
    try {
      ac = ac || new AudioContext();
      const o = ac.createOscillator(),
        gn = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = notes[i];
      gn.gain.setValueAtTime(0.08, ac.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);
      o.connect(gn).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 0.42);
    } catch (err) {}
  });
  const kn = $('#knob');
  let kv = 40,
    sy = 0;
  const setK = (v) => {
    kv = Math.max(0, Math.min(100, v));
    kn.style.setProperty('--v', kv * 0.83 + '%');
    kn.setAttribute('aria-valuenow', Math.round(kv));
  };
  setK(40);
  kn.addEventListener('pointerdown', (e) => {
    sy = e.clientY;
    kn.setPointerCapture(e.pointerId);
  });
  kn.addEventListener('pointermove', (e) => {
    if (!kn.hasPointerCapture(e.pointerId)) return;
    setK(kv + (sy - e.clientY) * 0.6);
    sy = e.clientY;
  });
  kn.addEventListener('keydown', (e) => {
    if (/Up|Right/.test(e.key)) setK(kv + 5);
    if (/Down|Left/.test(e.key)) setK(kv - 5);
  });
  /* ripple tile */
  const rp = $('#rip'),
    rg = rp.getContext('2d');
  let drops = [],
    rlast = 0,
    rvis = false;
  const addDrop = (e) => {
    const r = rp.getBoundingClientRect();
    drops.push({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, t: performance.now() });
    if (drops.length > 6) drops.shift();
  };
  rp.addEventListener('pointerdown', addDrop);
  let mv = 0;
  rp.addEventListener('pointermove', (e) => {
    if (performance.now() - mv > 250) {
      mv = performance.now();
      addDrop(e);
    }
  });
  function ripple(t) {
    if (rvis && t - rlast >= D) {
      rlast = t;
      const px = 4;
      if (rp.width !== Math.ceil(rp.clientWidth / px)) {
        rp.width = Math.ceil(rp.clientWidth / px);
        rp.height = Math.ceil(rp.clientHeight / px);
      }
      const w = rp.width,
        h = rp.height;
      if (w && h) {
        const im = rg.createImageData(w, h),
          d = im.data;
        if (!drops.length) drops.push({ x: 0.5, y: 0.5, t: t - 400 });
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            let v = 0;
            for (const p of drops) {
              const age = (t - p.t) / 1000;
              const dist = Math.hypot(x / w - p.x, y / h - p.y);
              const k = dist - age * 0.35;
              if (k < 0 && k > -0.25) v += Math.cos(k * 40) * 0.5 * (1 + k * 4) * Math.max(0, 1 - age * 0.5);
            }
            const c = tone(Math.max(0, Math.min(1, v * 1.5 + 0.04)), x, y),
              i = (y * w + x) * 4;
            d[i] = c[0];
            d[i + 1] = c[1];
            d[i + 2] = c[2];
            d[i + 3] = 255;
          }
        rg.putImageData(im, 0, 0);
        drops = drops.filter((p) => t - p.t < 2400);
        if (!drops.length && !rm.matches) drops.push({ x: Math.random() * 0.6 + 0.2, y: Math.random() * 0.6 + 0.2, t });
      }
    }
    if (!rm.matches) requestAnimationFrame(ripple);
  }
  requestAnimationFrame(ripple);
  if (rm.matches) {
    rvis = true;
    ripple(1e9);
  }
  const pio = new IntersectionObserver((es) =>
    es.forEach((e) => {
      e.target.classList.toggle('paused', !e.isIntersecting);
      if (e.target.contains(rp)) rvis = e.isIntersecting;
    }),
  );
  document.querySelectorAll('.tile').forEach((t) => pio.observe(t));

  /* section rail */
  const secs = ['s-overview', 's-idea', 's-features', 's-impact'].map((id) => document.getElementById(id)),
    links = [...document.querySelectorAll('#rail a')];
  const setR = () => {
    let c = 0;
    secs.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.4) c = i;
    });
    links.forEach((a, i) => a.toggleAttribute('aria-current', i === c));
  };
  addEventListener('scroll', setR, { passive: true });
  setR();

  /* arrivals */
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add(e.target.matches('.m b') ? 'go' : 'in');
      }),
    { rootMargin: '0px 0px -15% 0px' },
  );
  document.querySelectorAll('.arr,.m b').forEach((el) => io.observe(el));
}
