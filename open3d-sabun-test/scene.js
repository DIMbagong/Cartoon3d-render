    import * as THREE from 'three';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
    
    // ============================================================================
    // BLOK 0 — KONSTANTA TERKUNCI
    // ============================================================================
    export const TOTAL = 102.9;
    
    const SET_X = { A: 0, B: 120, C: 240, D: 360, E: 480, F: 600 };
    
    const WINDOWS = {
      A: [0.0, 7.8],
      B: [7.8, 40.0],
      C: [40.0, 64.7],
      D: [64.7, 71.5],
      E: [71.5, 89.3],
      F: [89.3, 104.5],
    };
    
    const CAM_FOV = 42;
    const CAM_ASPECT = 720 / 1280;
    
    // ============================================================================
    // HELPER MATEMATIKA, PRNG DETERMINISTIK & FISIKA SEMI-IMPLICIT EULER (dt=1/240)
    // ============================================================================
    function clamp01(x) {
      return x < 0 ? 0 : x > 1 ? 1 : x;
    }
    
    function lerp(a, b, u) {
      return a + (b - a) * u;
    }
    
    function smooth(u) {
      const c = clamp01(u);
      return c * c * (3 - 2 * c);
    }
    
    function smoothRange(t, a, b) {
      if (b <= a) return t >= a ? 1 : 0;
      return smooth((t - a) / (b - a));
    }
    
    function easeIO(u) {
      const c = clamp01(u);
      return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
    }
    
    function makePrng(seed) {
      let s = seed >>> 0;
      return function next() {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    
    function randRange(rng, min, max) {
      return min + (max - min) * rng();
    }
    
    // Integrator semi-implicit Euler (symplectic Euler) deterministik dt = 1/240
    function eulerBasis(init, elapsed, forceFn, dt = 1 / 240) {
      const st = {
        px: init.px || 0,
        py: init.py || 0,
        pz: init.pz || 0,
        vx: init.vx || 0,
        vy: init.vy || 0,
        vz: init.vz || 0,
        rx: init.rx || 0,
        ry: init.ry || 0,
        rz: init.rz || 0,
        wx: init.wx || 0,
        wy: init.wy || 0,
        wz: init.wz || 0,
      };
      if (elapsed <= 0) return st;
      const steps = Math.floor(elapsed / dt);
      const rem = elapsed - steps * dt;
      const groundY = init.groundY !== undefined ? init.groundY : 0.25;
      const rest = init.restitution !== undefined ? init.restitution : 0.28;
      const drag = init.drag !== undefined ? init.drag : 0.16;
      const acc = { ax: 0, ay: -9.81, az: 0 };
    
      const integrateStep = (h, tCur) => {
        acc.ax = 0;
        acc.ay = -9.81;
        acc.az = 0;
        if (forceFn) forceFn(st, tCur, acc, init);
        // Semi-implicit: update kecepatan terlebih dahulu, lalu posisi
        const damp = Math.max(0, 1 - drag * h);
        st.vx = (st.vx + acc.ax * h) * damp;
        st.vy = (st.vy + acc.ay * h) * damp;
        st.vz = (st.vz + acc.az * h) * damp;
        st.px += st.vx * h;
        st.py += st.vy * h;
        st.pz += st.vz * h;
        st.rx += st.wx * h;
        st.ry += st.wy * h;
        st.rz += st.wz * h;
        if (st.py < groundY) {
          st.py = groundY;
          if (st.vy < 0) st.vy = -st.vy * rest;
          st.vx *= 0.72;
          st.vz *= 0.72;
          st.wx *= 0.7;
          st.wy *= 0.7;
          st.wz *= 0.7;
        }
      };
    
      let tCur = 0;
      for (let i = 0; i < steps; i++) {
        integrateStep(dt, tCur);
        tCur += dt;
      }
      if (rem > 1e-6) integrateStep(rem, tCur);
      return st;
    }
    
    // Pre-bake lintasan semi-implicit Euler dt=1/240 agar sampling per frame O(1)
    function bakeEulerTrack(items, maxDur, forceFn, dt = 1 / 240, sampleHz = 60) {
      const subPerSample = Math.max(1, Math.round((1 / sampleHz) / dt));
      const numSamples = Math.ceil(maxDur * sampleHz) + 2;
      const stride = 6; // px, py, pz, rx, ry, rz
      const tracks = new Array(items.length);
      const acc = { ax: 0, ay: -9.81, az: 0 };
    
      for (let idx = 0; idx < items.length; idx++) {
        const it = items[idx];
        const buf = new Float32Array(numSamples * stride);
        const st = {
          px: it.px, py: it.py, pz: it.pz,
          vx: it.vx, vy: it.vy, vz: it.vz,
          rx: it.rx || 0, ry: it.ry || 0, rz: it.rz || 0,
          wx: it.wx || 0, wy: it.wy || 0, wz: it.wz || 0,
        };
        const groundY = it.groundY !== undefined ? it.groundY : 0.25;
        const rest = it.restitution !== undefined ? it.restitution : 0.26;
        const drag = it.drag !== undefined ? it.drag : 0.14;
        let tCur = 0;
    
        for (let s = 0; s < numSamples; s++) {
          const o = s * stride;
          buf[o] = st.px;
          buf[o + 1] = st.py;
          buf[o + 2] = st.pz;
          buf[o + 3] = st.rx;
          buf[o + 4] = st.ry;
          buf[o + 5] = st.rz;
          for (let k = 0; k < subPerSample; k++) {
            acc.ax = 0;
            acc.ay = -9.81;
            acc.az = 0;
            if (forceFn) forceFn(st, tCur, acc, it);
            const damp = Math.max(0, 1 - drag * dt);
            st.vx = (st.vx + acc.ax * dt) * damp;
            st.vy = (st.vy + acc.ay * dt) * damp;
            st.vz = (st.vz + acc.az * dt) * damp;
            st.px += st.vx * dt;
            st.py += st.vy * dt;
            st.pz += st.vz * dt;
            st.rx += st.wx * dt;
            st.ry += st.wy * dt;
            st.rz += st.wz * dt;
            if (st.py < groundY) {
              st.py = groundY;
              if (st.vy < 0) st.vy = -st.vy * rest;
              st.vx *= 0.72;
              st.vz *= 0.72;
              st.wx *= 0.68;
              st.wy *= 0.68;
              st.wz *= 0.68;
            }
            tCur += dt;
          }
        }
        tracks[idx] = buf;
      }
      return { tracks, sampleHz, numSamples, stride };
    }
    
    function sampleEulerTrack(baked, idx, elapsed, outObj) {
      const buf = baked.tracks[idx];
      const f = Math.max(0, Math.min(baked.numSamples - 1.0001, elapsed * baked.sampleHz));
      const i0 = Math.floor(f);
      const i1 = Math.min(baked.numSamples - 1, i0 + 1);
      const a = f - i0;
      const o0 = i0 * baked.stride;
      const o1 = i1 * baked.stride;
      outObj.position.set(
        lerp(buf[o0], buf[o1], a),
        lerp(buf[o0 + 1], buf[o1 + 1], a),
        lerp(buf[o0 + 2], buf[o1 + 2], a)
      );
      outObj.rotation.set(
        lerp(buf[o0 + 3], buf[o1 + 3], a),
        lerp(buf[o0 + 4], buf[o1 + 4], a),
        lerp(buf[o0 + 5], buf[o1 + 5], a)
      );
    }
    
    // ============================================================================
    // HELPER TEKSTUR KANVAS PROSEDURAL & KARTU INFO BILLBOARD
    // ============================================================================
    function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      drawFn(ctx, w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      if (repeatX !== 1 || repeatY !== 1) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
      }
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    }
    
    function createInfoCard(badge, lines, accent = '#FFB35C') {
      const tex = makeCanvasTex(1020, 320, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const r = 28;
        const drawRoundRect = (x, y, rw, rh, rad) => {
          ctx.beginPath();
          ctx.moveTo(x + rad, y);
          ctx.lineTo(x + rw - rad, y);
          ctx.quadraticCurveTo(x + rw, y, x + rw, y + rad);
          ctx.lineTo(x + rw, y + rh - rad);
          ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rad, y + rh);
          ctx.lineTo(x + rad, y + rh);
          ctx.quadraticCurveTo(x, y + rh, x, y + rh - rad);
          ctx.lineTo(x, y + rad);
          ctx.quadraticCurveTo(x, y, x + rad, y);
          ctx.closePath();
        };
    
        // Panel kaca gelap kontras tinggi agar terbaca di latar terang & gelap
        drawRoundRect(16, 16, w - 32, h - 32, r);
        const bg = ctx.createLinearGradient(0, 16, w, h - 16);
        bg.addColorStop(0, 'rgba(16, 22, 32, 0.88)');
        bg.addColorStop(1, 'rgba(24, 34, 48, 0.84)');
        ctx.fillStyle = bg;
        ctx.fill();
    
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.stroke();
    
        // Garis aksen kiri
        drawRoundRect(34, 36, 12, h - 72, 6);
        ctx.fillStyle = accent;
        ctx.fill();
    
        // Pill badge
        ctx.font = '800 32px system-ui, -apple-system, Segoe UI, sans-serif';
        const bw = Math.min(w - 140, ctx.measureText(badge).width + 52);
        drawRoundRect(68, 42, bw, 56, 28);
        ctx.fillStyle = accent;
        ctx.fill();
    
        ctx.fillStyle = '#11161F';
        ctx.textBaseline = 'middle';
        ctx.fillText(badge, 94, 71);
    
        // Baris teks utama (maks 34 karakter/baris)
        ctx.fillStyle = '#F7F9FC';
        ctx.font = '700 44px system-ui, -apple-system, Segoe UI, sans-serif';
        if (lines[0]) ctx.fillText(lines[0], 68, 158);
        ctx.fillStyle = 'rgba(232, 239, 248, 0.92)';
        ctx.font = '500 40px system-ui, -apple-system, Segoe UI, sans-serif';
        if (lines[1]) ctx.fillText(lines[1], 68, 232);
      });
    
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6 / 5.1), mat);
      mesh.renderOrder = 999;
      mesh.frustumCulled = false;
      mesh.visible = false;
      return mesh;
    }
    
    function cardWindowAlpha(t, fullStart, fullEnd, fade = 0.38) {
      if (t < fullStart - fade || t > fullEnd + fade) return 0;
      const fadeIn = fullStart <= 0.01 ? 1 : smoothRange(t, fullStart - fade, fullStart);
      const fadeOut = 1 - smoothRange(t, fullEnd, fullEnd + fade);
      return clamp01(Math.min(fadeIn, fadeOut));
    }
    
    const _refCam = new THREE.PerspectiveCamera(CAM_FOV, CAM_ASPECT, 0.1, 500);
    const _vFwd = new THREE.Vector3();
    const _vUp = new THREE.Vector3();
    const _vPos = new THREE.Vector3();
    
    function updateCardBillboard(card, camOrT, groupOffsetX, alpha) {
      if (!card) return;
      if (alpha <= 0.004) {
        card.visible = false;
        card.material.opacity = 0;
        return;
      }
      const cam = typeof camOrT === 'number' ? syncRefCam(camOrT) : (camOrT || _refCam);
      const d = 4.2;
      const halfH = d * Math.tan(THREE.MathUtils.degToRad((cam.fov || CAM_FOV) * 0.5));
      const halfW = halfH * (cam.aspect || CAM_ASPECT);
    
      _vFwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
      _vUp.set(0, 1, 0).applyQuaternion(cam.quaternion);
    
      // Tampil di 55% atas frame (+0.61 * halfH aman dari tepi atas)
      const slideOffset = (1 - smooth(alpha)) * 0.045 * halfH;
      _vPos
        .copy(cam.position)
        .addScaledVector(_vFwd, d)
        .addScaledVector(_vUp, halfH * 0.61 + slideOffset);
    
      card.position.set(_vPos.x - groupOffsetX, _vPos.y, _vPos.z);
      card.quaternion.copy(cam.quaternion);
      const cardW = halfW * 2 * 0.88;
      card.scale.set(cardW, cardW, 1);
      card.material.opacity = alpha;
      card.visible = true;
    }
    
    // ============================================================================
    // TEKSTUR ARSITEKTUR & ALAM (UNTUK SEMUA SET)
    // ============================================================================
    function makeSkyBackdropTex(topHex, midHex, botHex, sunCfg, silhouetteCfg, seed) {
      const rng = makePrng(seed);
      return makeCanvasTex(1024, 512, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, topHex);
        grad.addColorStop(0.55, midHex);
        grad.addColorStop(1.0, botHex);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
    
        if (sunCfg) {
          const sx = sunCfg.x * w;
          const sy = sunCfg.y * h;
          const sr = sunCfg.r * h;
          const sg = ctx.createRadialGradient(sx, sy, sr * 0.08, sx, sy, sr);
          sg.addColorStop(0, sunCfg.core || 'rgba(255,248,225,0.95)');
          sg.addColorStop(0.35, sunCfg.halo || 'rgba(255,195,110,0.45)');
          sg.addColorStop(1, 'rgba(255,180,92,0)');
          ctx.fillStyle = sg;
          ctx.fillRect(0, 0, w, h);
        }
    
        // Awan siang/sore lembut
        for (let i = 0; i < 16; i++) {
          const cx = rng() * w;
          const cy = h * (0.12 + rng() * 0.42);
          const cw = 70 + rng() * 140;
          const ch = 16 + rng() * 24;
          ctx.fillStyle = sunCfg && sunCfg.cloudColor ? sunCfg.cloudColor : 'rgba(255,252,245,0.52)';
          for (let p = 0; p < 4; p++) {
            ctx.beginPath();
            ctx.ellipse(
              cx + (p - 1.5) * cw * 0.25,
              cy + (rng() - 0.5) * ch * 0.5,
              cw * (0.28 + rng() * 0.16),
              ch * (0.55 + rng() * 0.35),
              0, 0, Math.PI * 2
            );
            ctx.fill();
          }
        }
    
        // Siluet horizon (skyline kota atau perbukitan + akuaduk Romawi)
        if (silhouetteCfg && silhouetteCfg.type === 'skyline') {
          const baseY = h * 0.78;
          // Lapis jauh
          ctx.fillStyle = silhouetteCfg.farColor || '#7C8FA6';
          ctx.fillRect(0, baseY, w, h - baseY);
          let x = 0;
          while (x < w) {
            const bw = 18 + rng() * 38;
            const bh = 35 + rng() * 115;
            ctx.fillRect(x, baseY - bh, bw - 3, bh + 4);
            x += bw;
          }
          // Lapis agak dekat
          ctx.fillStyle = silhouetteCfg.nearColor || '#667587';
          x = 0;
          while (x < w) {
            const bw = 22 + rng() * 44;
            const bh = 25 + rng() * 88;
            ctx.fillRect(x, baseY + 12 - bh, bw - 4, bh + 18);
            x += bw;
          }
        } else if (silhouetteCfg && silhouetteCfg.type === 'hills') {
          const drawRidge = (yFrac, amp, freq, phase, col) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w; x += 16) {
              const u = x / w;
              const y = h * yFrac - Math.sin(u * Math.PI * freq + phase) * amp
                - Math.cos(u * Math.PI * freq * 2.1 + phase) * amp * 0.35;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();
          };
          drawRidge(0.75, 34, 3.2, 0.5, silhouetteCfg.farColor || '#8BA4BD');
          drawRidge(0.84, 24, 4.6, 1.9, silhouetteCfg.nearColor || '#9E8D74');
          // Siluet akuaduk jauh
          ctx.fillStyle = '#8F7B63';
          const aqY = h * 0.77;
          ctx.fillRect(w * 0.14, aqY, w * 0.32, 9);
          for (let i = 0; i < 12; i++) {
            ctx.fillRect(w * 0.15 + i * (w * 0.026), aqY + 9, 8, 36);
          }
        }
      });
    }
    
    function makeAsphaltTex(seed = 11) {
      const rng = makePrng(seed);
      return makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#4A5058';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 3500; i++) {
          const v = 64 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
          ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 2, 2 + rng() * 2);
        }
        // Marka tepi putih
        ctx.fillStyle = '#E6EAEE';
        ctx.fillRect(26, 0, 10, h);
        ctx.fillRect(w - 36, 0, 10, h);
        // Marka tengah putus-putus kuning-hangat
        ctx.fillStyle = '#F2C15A';
        for (let y = 16; y < h; y += 96) {
          ctx.fillRect(w * 0.5 - 6, y, 12, 52);
        }
      }, 1, 5);
    }
    
    function makeFacadeTex(baseHex, litHex, cols, rows, seed) {
      const rng = makePrng(seed);
      return makeCanvasTex(256, 512, (ctx, w, h) => {
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, w, h);
        // Garis panel beton horizontal
        ctx.fillStyle = 'rgba(20, 28, 38, 0.14)';
        const rowH = h / rows;
        const colW = w / cols;
        for (let r = 0; r < rows; r++) {
          ctx.fillRect(0, r * rowH, w, 4);
          for (let c = 0; c < cols; c++) {
            const padX = colW * 0.16;
            const padY = rowH * 0.2;
            const wx = c * colW + padX;
            const wy = r * rowH + padY;
            const ww = colW - padX * 2;
            const wh = rowH - padY * 2;
            const isLit = rng() < 0.34;
            ctx.fillStyle = isLit ? litHex : (rng() < 0.5 ? '#5E7C99' : '#4B657E');
            ctx.fillRect(wx, wy, ww, wh);
            // Refleksi langit miring pada kaca
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(wx + 2, wy + 2, ww * 0.45, wh * 0.35);
          }
        }
      });
    }
    
    function makeStonePlazaTex(seed = 23) {
      const rng = makePrng(seed);
      return makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#CFC0A5';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const cols = 8;
        const rw = w / cols;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (rw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const x = c * rw + off;
            const y = r * rh;
            const shade = Math.floor((rng() - 0.5) * 24);
            const R = Math.min(255, Math.max(0, 224 + shade));
            const G = Math.min(255, Math.max(0, 210 + shade));
            const B = Math.min(255, Math.max(0, 184 + shade));
            ctx.fillStyle = `rgb(${R},${G},${B})`;
            ctx.fillRect(x + 3, y + 3, rw - 6, rh - 6);
          }
        }
        ctx.fillStyle = 'rgba(130, 108, 84, 0.12)';
        for (let i = 0; i < 1200; i++) {
          ctx.fillRect(rng() * w, rng() * h, 3, 3);
        }
      }, 6, 6);
    }
    
    function makeRomanBrickTex(baseHex = '#C08552', seed = 31) {
      const rng = makePrng(seed);
      return makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#D9C8AE';
        ctx.fillRect(0, 0, w, h);
        const rows = 12;
        const cols = 4;
        const rh = h / rows;
        const rw = w / cols;
        const base = new THREE.Color(baseHex);
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (rw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const k = 0.86 + rng() * 0.26;
            const R = Math.min(255, Math.floor(base.r * 255 * k));
            const G = Math.min(255, Math.floor(base.g * 255 * k));
            const B = Math.min(255, Math.floor(base.b * 255 * k));
            ctx.fillStyle = `rgb(${R},${G},${B})`;
            ctx.fillRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 4);
          }
        }
      }, 3, 2);
    }
    
    function makeConcreteTex(baseHex = '#B8B0A0', seed = 41) {
      const rng = makePrng(seed);
      return makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 2400; i++) {
          const lum = 130 + Math.floor(rng() * 85);
          ctx.fillStyle = `rgba(${lum},${lum - 4},${lum - 10},0.35)`;
          const sz = 1 + rng() * 3.5;
          ctx.fillRect(rng() * w, rng() * h, sz, sz);
        }
        // Bintik kapur putih halus (lime clasts)
        ctx.fillStyle = 'rgba(248, 244, 232, 0.72)';
        for (let i = 0; i < 42; i++) {
          ctx.beginPath();
          ctx.arc(rng() * w, rng() * h, 1.4 + rng() * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
    
    function makePatentSheetTex(yearStr, titleStr, subStr, diagramType) {
      return makeCanvasTex(512, 384, (ctx, w, h) => {
        ctx.fillStyle = '#EFE3C8';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6E553B';
        ctx.lineWidth = 6;
        ctx.strokeRect(16, 16, w - 32, h - 32);
        ctx.lineWidth = 2;
        ctx.strokeRect(26, 26, w - 52, h - 52);
    
        ctx.fillStyle = '#3C2A1A';
        ctx.font = '800 54px Georgia, serif';
        ctx.fillText(yearStr, 46, 86);
        ctx.font = '700 28px Georgia, serif';
        ctx.fillText(titleStr, 46, 130);
        ctx.font = 'italic 22px Georgia, serif';
        ctx.fillStyle = '#5E4630';
        ctx.fillText(subStr, 46, 164);
    
        // Sketsa teknis
        ctx.strokeStyle = '#4B3624';
        ctx.lineWidth = 3;
        if (diagramType === 'kiln') {
          // Sketsa tanur semen Portland 1824
          ctx.beginPath();
          ctx.moveTo(150, 326);
          ctx.lineTo(185, 200);
          ctx.lineTo(245, 200);
          ctx.lineTo(280, 326);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = '#C96A32';
          ctx.beginPath();
          ctx.arc(215, 294, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeRect(320, 225, 130, 95);
          ctx.font = '600 18px monospace';
          ctx.fillStyle = '#3C2A1A';
          ctx.fillText('CaO + SiO2', 334, 264);
          ctx.fillText('1450 C', 350, 296);
        } else {
          // Sketsa kisi besi beton bertulang 1867
          ctx.strokeRect(72, 212, 368, 108);
          ctx.strokeStyle = '#3D536B';
          ctx.lineWidth = 4;
          for (let x = 96; x <= 416; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, 224);
            ctx.lineTo(x, 308);
            ctx.stroke();
          }
          for (let y = 236; y <= 296; y += 30) {
            ctx.beginPath();
            ctx.moveTo(84, y);
            ctx.lineTo(428, y);
            ctx.stroke();
          }
        }
      });
    }
    
    function addSimpleTree(parent, x, y, z, scale, foliageHex, trunkHex = '#6A4B33', style = 'round') {
      const tg = new THREE.Group();
      tg.position.set(x, y, z);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.9 * scale, 7),
        new THREE.MeshStandardMaterial({ color: trunkHex, roughness: 0.9 })
      );
      trunk.position.y = 0.95 * scale;
      tg.add(trunk);
    
      const crown = new THREE.Group();
      crown.position.y = 2.0 * scale;
      const fMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.82 });
      if (style === 'cypress') {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.68 * scale, 3.6 * scale, 8), fMat);
        cone.position.y = 1.4 * scale;
        crown.add(cone);
      } else {
        const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * scale, 1), fMat);
        p1.position.y = 0.65 * scale;
        const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.78 * scale, 1), fMat);
        p2.position.set(0.55 * scale, 0.3 * scale, 0.35 * scale);
        const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 * scale, 1), fMat);
        p3.position.set(-0.5 * scale, 0.35 * scale, -0.3 * scale);
        crown.add(p1, p2, p3);
      }
      tg.add(crown);
      parent.add(tg);
      return { root: tg, crown };
    }
    
    // ============================================================================
    // BLOK 4 — CAM_SEGMENTS LENGKAP A–F
    // Kontrak koordinat lintas bagian:
    //   Set A (X=0):   Menara hero (0,0,-10), koridor jalan Z=[-50..26], gedung kiri/kanan X=±14
    //   Set B (X=120): Pantheon sumbu (120,0,-14) terbuka sektor +X (dx>14 & r>=16 di luar),
    //                  meja uji retak (138,0,10), ruang arsip X=[147..163] pintu (147,2.8,2)
    //   Set C (X=240): Desa kayu/bata/batu Z=[8..26], jurang & menara hantu Z=[-4..10],
    //                  Bendungan Hoover melengkung Z=-12 dgn pipa pendingin di muka +Z
    //   Set D (X=360): Gang kota kayu/bata/batu rendah Z=[-22..18], senja ke malam berlentera
    //   Set E (X=480): Plaza skala 30 miliar ton & kubus 3 ton (477,0,-4),
    //                  timbangan massa buatan 60% vs biomassa (486,0,-8)
    //   Set F (X=600): Aula planetarium melingkar R=24, bola Bumi & cincin tanur (600,6.8,-4)
    // ============================================================================
        const CAM_SEGMENTS = [
      // --- SET A (gesit recut) ---
      { t0: 0.00, t1: 1.80, p0: [2.40, 9.60, 21.50], p1: [-2.39, 11.42, 13.82], l0: [0.00, 11.50, -10.00], l1: [0.00, 12.41, -10.00], r0: 0.000, r1: -0.012 },
      { t0: 1.80, t1: 3.10, p0: [-2.15, 11.52, 11.44], p1: [-3.03, 11.87, 9.95], l0: [0.00, 12.41, -10.00], l1: [0.00, 12.59, -10.00], r0: -0.012, r1: -0.015 },
      { t0: 3.10, t1: 5.40, p0: [-3.37, 11.79, 12.17], p1: [3.73, 10.22, 6.26], l0: [0.00, 12.59, -10.00], l1: [0.00, 9.83, -10.00], r0: -0.015, r1: 0.020 },
      { t0: 5.40, t1: 6.90, p0: [4.10, 10.25, 7.88], p1: [4.78, 9.66, 8.99], l0: [0.00, 9.83, -10.00], l1: [0.11, 9.52, -10.00], r0: 0.020, r1: 0.023 },
      { t0: 6.90, t1: 8.37, p0: [5.58, 8.42, 9.63], p1: [6.38, 7.62, 11.17], l0: [0.34, 8.91, -10.00], l1: [0.50, 8.51, -10.00], r0: 0.028, r1: 0.032 },
      { t0: 8.37, t1: 9.85, p0: [6.38, 7.62, 11.17], p1: [11.20, 8.20, 5.20], l0: [0.50, 8.51, -10.00], l1: [14.50, 8.00, -4.00], r0: 0.032, r1: 0.000 },
      // --- SET B (gesit recut) ---
      { t0: 9.85, t1: 11.35, p0: [144.00, 11.00, 17.50], p1: [142.27, 10.65, 13.69], l0: [122.00, 7.40, -10.50], l1: [121.31, 8.16, -11.88], r0: 0.000, r1: 0.000 },
      { t0: 11.35, t1: 13.35, p0: [140.17, 10.40, 11.14], p1: [139.34, 10.25, 8.80], l0: [121.31, 8.16, -11.88], l1: [120.94, 8.56, -12.59], r0: 0.000, r1: 0.000 },
      { t0: 13.35, t1: 14.55, p0: [141.38, 10.44, 11.18], p1: [140.12, 9.81, 2.32], l0: [120.94, 8.56, -12.59], l1: [120.31, 9.19, -13.54], r0: 0.000, r1: 0.000 },
      { t0: 14.55, t1: 16.95, p0: [142.10, 9.87, 3.90], p1: [140.98, 9.23, -2.76], l0: [120.31, 9.19, -13.54], l1: [119.72, 8.95, -14.00], r0: 0.000, r1: 0.000 },
      { t0: 16.95, t1: 18.65, p0: [138.01, 8.52, -7.93], p1: [136.60, 7.60, -13.50], l0: [119.07, 9.05, -14.00], l1: [118.20, 9.20, -14.00], r0: 0.000, r1: 0.000 },
      { t0: 18.65, t1: 20.05, p0: [136.60, 7.60, -13.50], p1: [131.15, 5.44, -13.82], l0: [118.20, 9.20, -14.00], l1: [116.17, 4.76, -14.00], r0: 0.000, r1: 0.000 },
      { t0: 20.05, t1: 22.25, p0: [131.15, 5.44, -13.82], p1: [127.43, 4.12, -12.66], l0: [116.17, 4.76, -14.00], l1: [115.77, 2.51, -15.15], r0: 0.000, r1: 0.000 },
      { t0: 22.25, t1: 23.85, p0: [127.43, 4.12, -12.66], p1: [126.85, 4.06, -10.34], l0: [115.77, 2.51, -15.15], l1: [117.74, 2.97, -16.06], r0: 0.000, r1: 0.000 },
      { t0: 23.85, t1: 26.35, p0: [126.85, 4.06, -10.34], p1: [136.80, 3.94, 8.81], l0: [117.74, 2.97, -16.06], l1: [137.95, 1.93, 9.90], r0: 0.000, r1: 0.000 },
      { t0: 26.35, t1: 28.25, p0: [136.90, 3.38, 13.28], p1: [137.40, 3.24, 13.21], l0: [138.00, 1.85, 10.00], l1: [138.00, 1.85, 10.00], r0: 0.000, r1: 0.000 },
      { t0: 28.25, t1: 29.60, p0: [137.40, 3.24, 13.21], p1: [138.77, 2.96, 12.42], l0: [138.00, 1.85, 10.00], l1: [138.00, 1.85, 10.00], r0: 0.000, r1: 0.000 },
      { t0: 29.60, t1: 31.70, p0: [138.77, 2.96, 12.42], p1: [140.44, 3.11, 8.21], l0: [138.00, 1.85, 10.00], l1: [144.77, 2.12, 6.72], r0: 0.000, r1: 0.000 },
      { t0: 31.70, t1: 33.50, p0: [140.44, 3.11, 8.21], p1: [142.80, 3.35, 2.20], l0: [144.77, 2.12, 6.72], l1: [154.50, 2.50, 2.00], r0: 0.000, r1: 0.000 },
      { t0: 33.50, t1: 34.80, p0: [142.80, 3.35, 2.20], p1: [148.04, 3.25, 2.33], l0: [154.50, 2.50, 2.00], l1: [155.17, 2.30, 1.87], r0: 0.000, r1: 0.000 },
      { t0: 34.80, t1: 37.10, p0: [150.13, 3.21, 2.39], p1: [152.05, 2.88, 1.04], l0: [155.44, 2.22, 1.81], l1: [155.50, 2.11, 0.90], r0: 0.000, r1: 0.000 },
      { t0: 37.10, t1: 38.60, p0: [152.05, 2.88, 1.04], p1: [152.05, 2.93, 3.02], l0: [155.50, 2.11, 0.90], l1: [155.50, 2.10, 2.54], r0: 0.000, r1: 0.000 },
      { t0: 38.60, t1: 39.87, p0: [152.05, 2.93, 3.02], p1: [161.20, 3.60, 2.10], l0: [155.50, 2.10, 2.54], l1: [168.00, 4.00, 2.00], r0: 0.000, r1: 0.000 },
      // --- SET C (gesit recut) ---
      { t0: 39.87, t1: 42.27, p0: [226.00, 15.00, 32.00], p1: [226.89, 14.73, 30.76], l0: [240.00, 4.00, 12.00], l1: [240.00, 4.18, 11.29], r0: 0.000, r1: 0.000 },
      { t0: 42.27, t1: 43.97, p0: [228.20, 13.68, 28.81], p1: [230.79, 12.96, 24.96], l0: [240.00, 4.18, 11.29], l1: [240.00, 4.75, 8.99], r0: 0.000, r1: 0.000 },
      { t0: 43.97, t1: 45.37, p0: [229.76, 13.87, 26.73], p1: [230.86, 13.54, 25.19], l0: [240.00, 4.75, 8.99], l1: [240.00, 4.97, 8.11], r0: 0.000, r1: 0.000 },
      { t0: 45.37, t1: 47.57, p0: [229.95, 14.40, 26.90], p1: [230.18, 14.42, 26.63], l0: [240.00, 4.97, 8.11], l1: [240.00, 5.00, 7.91], r0: 0.000, r1: -0.000 },
      { t0: 47.57, t1: 49.17, p0: [231.24, 13.71, 24.76], p1: [232.49, 14.84, 23.51], l0: [240.00, 5.00, 7.71], l1: [240.00, 5.00, 6.21], r0: -0.001, r1: -0.004 },
      { t0: 49.17, t1: 51.67, p0: [232.49, 14.84, 23.51], p1: [235.92, 17.92, 20.08], l0: [240.00, 5.00, 6.21], l1: [240.00, 5.00, 2.10], r0: -0.004, r1: -0.012 },
      { t0: 51.67, t1: 53.57, p0: [236.32, 16.63, 18.29], p1: [236.32, 16.76, 18.51], l0: [240.00, 5.00, 2.10], l1: [240.00, 5.08, 1.71], r0: -0.012, r1: -0.011 },
      { t0: 53.57, t1: 54.92, p0: [235.92, 18.06, 20.38], p1: [234.78, 18.91, 25.49], l0: [240.00, 5.08, 1.71], l1: [240.00, 6.22, -2.27], r0: -0.011, r1: -0.005 },
      { t0: 54.92, t1: 57.02, p0: [234.26, 20.18, 28.26], p1: [231.31, 22.13, 42.45], l0: [240.00, 6.22, -2.27], l1: [240.00, 8.90, -11.64], r0: -0.005, r1: 0.011 },
      { t0: 57.02, t1: 58.82, p0: [232.02, 20.99, 37.92], p1: [232.20, 20.98, 37.98], l0: [240.00, 8.98, -11.94], l1: [240.00, 9.01, -12.00], r0: 0.012, r1: 0.012 },
      { t0: 58.82, t1: 60.12, p0: [232.20, 20.98, 37.98], p1: [235.62, 20.60, 37.60], l0: [240.00, 9.01, -12.00], l1: [240.00, 9.10, -12.00], r0: 0.012, r1: 0.010 },
      { t0: 60.12, t1: 62.42, p0: [236.06, 19.45, 32.64], p1: [248.25, 18.13, 31.28], l0: [240.00, 9.10, -12.00], l1: [240.00, 9.48, -12.00], r0: 0.010, r1: 0.001 },
      { t0: 62.42, t1: 64.51, p0: [249.16, 19.09, 36.09], p1: [258.00, 22.00, 30.00], l0: [240.00, 9.48, -12.00], l1: [256.00, 11.00, -12.00], r0: 0.001, r1: 0.000 },
      // --- SET D (gesit recut) ---
      { t0: 64.51, t1: 66.71, p0: [356.20, 6.20, 16.00], p1: [359.52, 4.98, 9.18], l0: [360.00, 4.20, -10.00], l1: [360.00, 4.29, -10.87], r0: 0.000, r1: 0.000 },
      { t0: 66.71, t1: 68.31, p0: [359.57, 4.91, 7.17], p1: [360.06, 4.76, 6.15], l0: [360.00, 4.29, -10.87], l1: [359.99, 4.30, -11.04], r0: 0.000, r1: 0.000 },
      { t0: 68.31, t1: 69.93, p0: [360.07, 4.81, 8.05], p1: [362.46, 5.24, 2.93], l0: [359.99, 4.30, -11.04], l1: [359.56, 4.39, -12.32], r0: 0.000, r1: 0.000 },
      { t0: 69.93, t1: 71.56, p0: [362.75, 5.32, 4.45], p1: [365.82, 6.04, -3.88], l0: [359.56, 4.39, -12.32], l1: [370.00, 5.60, -14.00], r0: 0.000, r1: 0.000 },
      // --- SET E (gesit recut) ---
      { t0: 71.56, t1: 73.46, p0: [464.00, 8.00, 22.00], p1: [466.88, 7.28, 16.96], l0: [478.00, 5.00, -5.00], l1: [478.00, 5.36, -5.00], r0: 0.000, r1: 0.000 },
      { t0: 73.46, t1: 74.81, p0: [467.99, 7.09, 14.76], p1: [469.00, 6.85, 13.00], l0: [478.00, 5.36, -5.00], l1: [478.00, 5.50, -5.00], r0: 0.000, r1: 0.000 },
      { t0: 74.81, t1: 76.91, p0: [468.00, 7.00, 15.00], p1: [465.72, 9.28, 8.73], l0: [478.00, 5.50, -5.00], l1: [480.28, 6.92, -6.14], r0: 0.000, r1: 0.000 },
      { t0: 76.91, t1: 78.71, p0: [464.26, 9.52, 10.22], p1: [462.20, 11.30, 5.10], l0: [480.28, 6.92, -6.14], l1: [482.00, 8.00, -7.00], r0: 0.000, r1: 0.000 },
      { t0: 78.71, t1: 80.01, p0: [464.00, 11.00, 4.01], p1: [464.55, 10.86, 5.64], l0: [482.00, 8.00, -7.00], l1: [482.55, 7.93, -7.14], r0: 0.000, r1: 0.000 },
      { t0: 80.01, t1: 82.31, p0: [464.55, 10.86, 5.64], p1: [468.00, 10.00, 16.00], l0: [482.55, 7.93, -7.14], l1: [486.00, 7.50, -8.00], r0: 0.000, r1: 0.000 },
      { t0: 82.31, t1: 83.81, p0: [469.80, 9.75, 13.60], p1: [471.76, 9.41, 14.25], l0: [486.00, 7.50, -8.00], l1: [486.00, 7.39, -8.00], r0: 0.000, r1: 0.000 },
      { t0: 83.81, t1: 85.94, p0: [470.18, 9.64, 16.73], p1: [492.00, 7.00, 6.00], l0: [486.00, 7.39, -8.00], l1: [502.00, 5.50, -4.00], r0: 0.000, r1: 0.000 },
      // --- SET F (gesit recut) ---
      { t0: 85.94, t1: 87.74, p0: [588.00, 8.00, 16.00], p1: [588.57, 7.86, 14.87], l0: [600.00, 6.80, -4.00], l1: [600.00, 6.83, -4.00], r0: 0.000, r1: 0.000 },
      { t0: 87.74, t1: 89.04, p0: [589.71, 7.76, 12.98], p1: [590.83, 7.48, 10.74], l0: [600.00, 6.83, -4.00], l1: [600.00, 6.89, -4.00], r0: 0.000, r1: 0.000 },
      { t0: 89.04, t1: 91.34, p0: [589.81, 7.55, 12.38], p1: [591.04, 7.55, 11.95], l0: [600.00, 6.89, -4.00], l1: [600.00, 6.92, -4.00], r0: 0.000, r1: 0.001 },
      { t0: 91.34, t1: 92.84, p0: [590.14, 7.62, 13.54], p1: [604.04, 8.29, 12.85], l0: [600.00, 6.92, -4.00], l1: [600.00, 7.11, -4.00], r0: 0.001, r1: 0.007 },
      { t0: 92.84, t1: 94.84, p0: [607.46, 8.37, 11.13], p1: [610.00, 8.50, 11.00], l0: [600.00, 7.16, -4.00], l1: [600.00, 7.20, -4.00], r0: 0.009, r1: 0.010 },
      { t0: 94.84, t1: 96.04, p0: [610.00, 8.50, 11.00], p1: [609.23, 8.42, 11.46], l0: [600.00, 7.20, -4.00], l1: [600.00, 7.20, -4.00], r0: 0.010, r1: 0.009 },
      { t0: 96.04, t1: 98.44, p0: [608.31, 8.30, 9.91], p1: [600.45, 7.52, 14.63], l0: [600.00, 7.20, -4.00], l1: [600.00, 7.20, -4.00], r0: 0.009, r1: 0.001 },
      { t0: 98.44, t1: 100.14, p0: [600.50, 7.55, 16.70], p1: [600.00, 7.51, 17.04], l0: [600.00, 7.20, -4.00], l1: [600.00, 7.21, -4.00], r0: 0.001, r1: 0.000 },
      { t0: 100.14, t1: 101.54, p0: [600.00, 7.54, 19.15], p1: [600.00, 7.91, 20.71], l0: [600.00, 7.21, -4.00], l1: [600.00, 7.42, -4.00], r0: 0.000, r1: 0.000 },
      { t0: 101.54, t1: 102.90, p0: [600.00, 7.97, 18.86], p1: [600.00, 8.00, 19.00], l0: [600.00, 7.48, -4.00], l1: [600.00, 7.50, -4.00], r0: 0.000, r1: 0.000 },
    ];
    
    const _camPos = new THREE.Vector3();
    const _camTgt = new THREE.Vector3();
    
    function evalCamState(t) {
      const tt = Math.max(0, Math.min(TOTAL, t));
      let seg = CAM_SEGMENTS[CAM_SEGMENTS.length - 1];
      for (let i = 0; i < CAM_SEGMENTS.length; i++) {
        const s = CAM_SEGMENTS[i];
        if (tt >= s.t0 && tt <= s.t1) {
          seg = s;
          break;
        }
      }
      const u = seg.t1 > seg.t0 ? easeIO((tt - seg.t0) / (seg.t1 - seg.t0)) : 0;
      _camPos.set(
        lerp(seg.p0[0], seg.p1[0], u),
        lerp(seg.p0[1], seg.p1[1], u),
        lerp(seg.p0[2], seg.p1[2], u)
      );
      _camTgt.set(
        lerp(seg.l0[0], seg.l1[0], u),
        lerp(seg.l0[1], seg.l1[1], u),
        lerp(seg.l0[2], seg.l1[2], u)
      );
      const roll = lerp(seg.r0 || 0, seg.r1 || 0, u);
      return { pos: _camPos, target: _camTgt, roll };
    }
    
    function syncRefCam(t) {
      const { pos, target, roll } = evalCamState(t);
      _refCam.fov = CAM_FOV;
      _refCam.aspect = CAM_ASPECT;
      _refCam.position.copy(pos);
      _refCam.lookAt(target);
      if (Math.abs(roll) > 1e-5) _refCam.rotateZ(roll);
      _refCam.updateMatrixWorld(true);
      return _refCam;
    }
    
    function sampleCam(t) {
      const { pos, target, roll } = evalCamState(t);
      syncRefCam(t);
      const app = typeof window !== 'undefined' ? window.__app : null;
      if (app && app.camera) {
        app.camera.position.copy(pos);
        if (app.controls && app.controls.target) {
          app.controls.target.copy(target);
        }
        app.camera.lookAt(target);
        if (Math.abs(roll) > 1e-5) app.camera.rotateZ(roll);
        app.camera.updateMatrixWorld(true);
      }
    }
    
    // ============================================================================
    // BUILD SCENE — SCAFFOLD GRUP & PENCAHAYAAN DINAMIS PER SET
    // ============================================================================
    export function buildScene() {
      const group = new THREE.Group();
    
      // Grup A..F dibuat SEKALI pada posisi SET_X
      const gA = new THREE.Group(); gA.position.x = SET_X.A; group.add(gA);
      const gB = new THREE.Group(); gB.position.x = SET_X.B; group.add(gB);
      const gC = new THREE.Group(); gC.position.x = SET_X.C; group.add(gC);
      const gD = new THREE.Group(); gD.position.x = SET_X.D; group.add(gD);
      const gE = new THREE.Group(); gE.position.x = SET_X.E; group.add(gE);
      const gF = new THREE.Group(); gF.position.x = SET_X.F; group.add(gF);
    
      // Rig cahaya terarah & langit bersama yang berpindah mengikuti set aktif
      const hemiLight = new THREE.HemisphereLight('#A8C6E8', '#9B8974', 1.15);
      group.add(hemiLight);
      const keySun = new THREE.DirectionalLight('#FFF0D4', 1.85);
      keySun.position.set(24, 34, 22);
      group.add(keySun);
      group.add(keySun.target);
    
      const _bgCol = new THREE.Color('#7FB2E5');
      function applyEnvRig(setX, skyHex, groundHex, hemiInt, sunHex, sunInt, sunOffset, bgHex) {
        hemiLight.color.set(skyHex);
        hemiLight.groundColor.set(groundHex);
        hemiLight.intensity = hemiInt;
        keySun.color.set(sunHex);
        keySun.intensity = sunInt;
        keySun.position.set(setX + sunOffset[0], sunOffset[1], sunOffset[2]);
        keySun.target.position.set(setX, 2, -6);
        keySun.target.updateMatrixWorld();
        const app = typeof window !== 'undefined' ? window.__app : null;
        if (app && app.scene) {
          _bgCol.set(bgHex);
          if (!app.scene.background || !app.scene.background.isColor) {
            app.scene.background = _bgCol.clone();
          } else {
            app.scene.background.copy(_bgCol);
          }
        }
      }
    
      // ==========================================================================
      // SET A (0 – 7.8) — KOTA SORE CERAH
      // Palet: biru langit #7FB2E5, abu beton #9AA3AB, oranye matahari #FFB35C, hijau pohon #5E9C4F
      // ==========================================================================
      const rngA = makePrng(101);
    
      // 1. Lantai kota berbatas (blok aspal + trotoar + tepi jalan jelas)
      const asphaltTex = makeAsphaltTex(11);
      const cityPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(70, 0.6, 94),
        new THREE.MeshStandardMaterial({ color: '#7C858D', roughness: 0.92 })
      );
      cityPlinth.position.set(0, -0.3, -14);
      gA.add(cityPlinth);
    
      const mainRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(15.5, 90),
        new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 })
      );
      mainRoad.rotation.x = -Math.PI / 2;
      mainRoad.position.set(0, 0.02, -14);
      gA.add(mainRoad);
    
      const crossRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(66, 11.5),
        new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 })
      );
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.rotation.z = Math.PI / 2;
      crossRoad.position.set(0, 0.03, 2);
      gA.add(crossRoad);
    
      // Zebra cross di persimpangan
      const stripeMat = new THREE.MeshStandardMaterial({ color: '#EEF2F6', roughness: 0.8 });
      for (let i = -3; i <= 3; i++) {
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 3.2), stripeMat);
        s1.position.set(i * 1.9, 0.04, 8.6);
        gA.add(s1);
        const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 3.2), stripeMat);
        s2.position.set(i * 1.9, 0.04, -4.5);
        gA.add(s2);
      }
    
      // Trotoar kiri & kanan bertepi jelas
      const curbMat = new THREE.MeshStandardMaterial({ color: '#B4BCC4', roughness: 0.85 });
      [-1, 1].forEach((side) => {
        const swFront = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 24), curbMat);
        swFront.position.set(side * 20, 0.12, 20);
        gA.add(swFront);
        const swBack = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 54), curbMat);
        swBack.position.set(side * 20, 0.12, -31);
        gA.add(swBack);
      });
    
      // 2. Backdrop langit biru-keemasan TERANG + skyline jauh (menutup seluruh belakang & sayap)
      const skyTexA = makeSkyBackdropTex(
        '#7FB2E5',
        '#B5D2EC',
        '#FFB35C',
        { x: 0.72, y: 0.56, r: 0.55, core: 'rgba(255,244,212,0.96)', halo: 'rgba(255,179,92,0.52)', cloudColor: 'rgba(255,244,225,0.68)' },
        { type: 'skyline', farColor: '#8295A8', nearColor: '#6B7B8C' },
        109
      );
      const skyMatA = new THREE.MeshBasicMaterial({ map: skyTexA, side: THREE.DoubleSide });
      const backdropBackA = new THREE.Mesh(new THREE.PlaneGeometry(130, 68), skyMatA);
      backdropBackA.position.set(0, 28, -60);
      gA.add(backdropBackA);
      const backdropLeftA = new THREE.Mesh(new THREE.PlaneGeometry(110, 68), skyMatA);
      backdropLeftA.position.set(-46, 28, -12);
      backdropLeftA.rotation.y = Math.PI / 2;
      gA.add(backdropLeftA);
      const backdropRightA = new THREE.Mesh(new THREE.PlaneGeometry(110, 68), skyMatA);
      backdropRightA.position.set(46, 28, -12);
      backdropRightA.rotation.y = -Math.PI / 2;
      gA.add(backdropRightA);
    
      // 3. Dua baris gedung mengapit jalan + gedung penutup belakang
      const facadePalette = ['#9AA3AB', '#8C969F', '#ABB2B8', '#838D96', '#A2A7AC'];
      const roofMat = new THREE.MeshStandardMaterial({ color: '#6E7780', roughness: 0.9 });
      const ledgeMat = new THREE.MeshStandardMaterial({ color: '#C6CDD4', roughness: 0.8 });
    
      const buildStreetBuilding = (x, z, w, h, d, idx) => {
        const fTex = makeFacadeTex(
          facadePalette[idx % facadePalette.length],
          '#FFD28A',
          Math.max(3, Math.round(w * 0.7)),
          Math.max(5, Math.round(h * 0.55)),
          200 + idx * 17
        );
        const bGrp = new THREE.Group();
        bGrp.position.set(x, 0.24, z);
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.78 })
        );
        body.position.y = h * 0.5;
        bGrp.add(body);
        // Lis atap & unit AC
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.45, d + 0.45), ledgeMat);
        cornice.position.y = h + 0.2;
        bGrp.add(cornice);
        const ac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 1.3, d * 0.36), roofMat);
        ac.position.set(0, h + 1.05, 0);
        bGrp.add(ac);
        gA.add(bGrp);
      };
    
      const zSlotsA = [22, 13, -8, -18, -28, -38, -48];
      zSlotsA.forEach((zPos, i) => {
        const hL = 14 + randRange(rngA, 0, 14);
        const hR = 13 + randRange(rngA, 0, 15);
        buildStreetBuilding(-14.8, zPos, 8.8, hL, 8.4, i * 2);
        buildStreetBuilding(14.8, zPos, 8.8, hR, 8.4, i * 2 + 1);
      });
      // Gedung penutup belakang jalan
      buildStreetBuilding(-6.5, -49, 10.5, 22, 9.0, 20);
      buildStreetBuilding(6.5, -49, 10.5, 19, 9.0, 21);
    
      // Arkade gerbang penanda transisi fisik di tepi kanan jalan (x=11..15)
      const transArchMat = new THREE.MeshStandardMaterial({ color: '#B4BAC0', roughness: 0.8 });
      const transArch = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12.5, 6.2), transArchMat);
      transArch.position.set(13.2, 6.25, 2.0);
      gA.add(transArch);
    
      // 4. Dressing jalanan: lampu jalan, pohon trotoar, bangku, 4 mobil sederhana
      const poleMat = new THREE.MeshStandardMaterial({ color: '#3E4750', metalness: 0.4, roughness: 0.5 });
      const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#FFE0A3' });
      const treesA = [];
      [-1, 1].forEach((side) => {
        [18, 9.5, -7.5, -17.5, -28, -38].forEach((zPos, idx) => {
          // Lampu jalan
          const lp = new THREE.Group();
          lp.position.set(side * 8.6, 0.24, zPos);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.4, 6), poleMat);
          shaft.position.y = 2.7;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), poleMat);
          arm.position.set(-side * 0.7, 5.3, 0);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.24), lampGlowMat);
          bulb.position.set(-side * 1.35, 5.18, 0);
          lp.add(shaft, arm, bulb);
          gA.add(lp);
    
          // Pohon trotoar #5E9C4F
          if (idx < 5) {
            const tr = addSimpleTree(gA, side * 9.5, 0.24, zPos - 3.6, 0.95 + (idx % 2) * 0.18, '#5E9C4F');
            treesA.push({ crown: tr.crown, phase: idx * 1.1 + side });
          }
        });
      });
    
      // 4 mobil sederhana (2 bergerak halus di jalur, 2 berhenti di persimpangan)
      const makeCar = (colorHex, x, z, rotY) => {
        const cg = new THREE.Group();
        cg.position.set(x, 0.38, z);
        cg.rotation.y = rotY;
        const body = new THREE.Mesh(
          new RoundedBoxGeometry(1.75, 0.68, 3.6, 2, 0.12),
          new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, metalness: 0.25 })
        );
        body.position.y = 0.28;
        const cabin = new THREE.Mesh(
          new RoundedBoxGeometry(1.48, 0.56, 1.85, 2, 0.1),
          new THREE.MeshStandardMaterial({ color: '#4B647A', roughness: 0.25, metalness: 0.3 })
        );
        cabin.position.set(0, 0.82, -0.15);
        const wMat = new THREE.MeshStandardMaterial({ color: '#22262B', roughness: 0.9 });
        [[-0.84, 1.05], [0.84, 1.05], [-0.84, -1.05], [0.84, -1.05]].forEach(([wx, wz]) => {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10), wMat);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(wx, 0.0, wz);
          cg.add(wh);
        });
        const hlMat = new THREE.MeshBasicMaterial({ color: '#FFF2C6' });
        const tlMat = new THREE.MeshBasicMaterial({ color: '#FF5544' });
        [-0.55, 0.55].forEach((lx) => {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
          hl.position.set(lx, 0.34, 1.81);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tlMat);
          tl.position.set(lx, 0.34, -1.81);
          cg.add(hl, tl);
        });
        cg.add(body, cabin);
        gA.add(cg);
        return cg;
      };
      const carsA = [
        { mesh: makeCar('#D85A4A', -3.6, 15.0, Math.PI), z0: 15.0, speed: -2.2 },
        { mesh: makeCar('#E3B84D', 3.6, 5.5, 0), z0: 5.5, speed: 1.9 },
        { mesh: makeCar('#4B77A8', -3.6, -24.0, Math.PI), z0: -24.0, speed: 0 },
        { mesh: makeCar('#DCE2E8', 3.6, 18.5, 0), z0: 18.5, speed: 0 },
      ];
    
      // Awan & burung ambient bergerak di langit A
      const cloudsA = [];
      const cloudMatA = new THREE.MeshBasicMaterial({ color: '#FFF3DF', transparent: true, opacity: 0.72 });
      for (let i = 0; i < 6; i++) {
        const cg = new THREE.Group();
        const x0 = -32 + i * 13;
        cg.position.set(x0, 29 + (i % 3) * 3.2, -46 - (i % 2) * 6);
        for (let p = 0; p < 3; p++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(2.4 + p * 0.4, 10, 8), cloudMatA);
          puff.scale.set(1.9, 0.55, 0.7);
          puff.position.set((p - 1) * 2.6, (p % 2) * 0.45, 0);
          cg.add(puff);
        }
        gA.add(cg);
        cloudsA.push({ mesh: cg, x0, speed: 0.55 + (i % 3) * 0.22 });
      }
      const birdsA = [];
      const birdMatA = new THREE.MeshBasicMaterial({ color: '#394654' });
      for (let i = 0; i < 5; i++) {
        const bg = new THREE.Group();
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.18), birdMatA);
        wL.position.x = -0.28;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.18), birdMatA);
        wR.position.x = 0.28;
        bg.add(wL, wR);
        gA.add(bg);
        birdsA.push({ root: bg, wL, wR, x0: -14 + i * 5.2, y0: 21 + (i % 2) * 2.4, z0: -18 - i * 3.5, ph: i * 1.4 });
      }
    
      // 5. MENARA HERO DI TENGAH JALAN (0, 0, -10) + BEAT DISINTEGRASI SLOW-MOTION
      const towerGrp = new THREE.Group();
      towerGrp.position.set(0, 0.04, -10);
      gA.add(towerGrp);
    
      const heroPodium = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 1.5, 7.2),
        new THREE.MeshStandardMaterial({ color: '#8A949D', roughness: 0.85 })
      );
      heroPodium.position.y = 0.75;
      towerGrp.add(heroPodium);
    
      const heroCoreTex = makeFacadeTex('#9AA3AB', '#FFB35C', 5, 14, 303);
      const heroCoreMat = new THREE.MeshStandardMaterial({ map: heroCoreTex, roughness: 0.7, transparent: true, opacity: 1 });
      const heroCore = new THREE.Mesh(new THREE.BoxGeometry(5.6, 22.0, 5.6), heroCoreMat);
      heroCore.position.y = 12.5;
      towerGrp.add(heroCore);
    
      const heroCrown = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 3.4, 3.8),
        new THREE.MeshStandardMaterial({ color: '#AEB7BF', roughness: 0.65, transparent: true, opacity: 1 })
      );
      heroCrown.position.y = 25.0;
      towerGrp.add(heroCrown);
    
      // Fragmen beton menara digerakkan oleh fisika semi-implicit Euler dt=1/240
      const fragSpecsA = [];
      const fragMeshesA = [];
      const fragMat1 = new THREE.MeshStandardMaterial({ color: '#9AA3AB', roughness: 0.86 });
      const fragMat2 = new THREE.MeshStandardMaterial({ color: '#B7BFC6', roughness: 0.82 });
      const fragGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.08);
      const numLayers = 12;
      const perLayer = 9;
      for (let ly = 0; ly < numLayers; ly++) {
        const yBase = 2.8 + ly * 1.88;
        for (let k = 0; k < perLayer; k++) {
          const ang = (k / perLayer) * Math.PI * 2 + ly * 0.45;
          const rad = 1.65 + (k % 2) * 0.85;
          const sx = 0.75 + randRange(rngA, 0, 0.95);
          const sy = 0.7 + randRange(rngA, 0, 0.85);
          const sz = 0.65 + randRange(rngA, 0, 0.85);
          const m = new THREE.Mesh(fragGeo, (ly + k) % 2 === 0 ? fragMat1 : fragMat2);
          m.scale.set(sx, sy, sz);
          m.visible = false;
          towerGrp.add(m);
          fragMeshesA.push(m);
    
          const outSpd = 3.2 + (ly / numLayers) * 6.5 + randRange(rngA, 0, 2.8);
          fragSpecsA.push({
            px: Math.cos(ang) * rad,
            py: yBase,
            pz: Math.sin(ang) * rad,
            vx: Math.cos(ang) * outSpd + randRange(rngA, -0.8, 0.8),
            vy: 1.8 + (ly / numLayers) * 4.2 + randRange(rngA, 0, 2.2),
            vz: Math.sin(ang) * outSpd + randRange(rngA, -0.8, 0.8),
            rx: randRange(rngA, -1, 1),
            ry: randRange(rngA, -1, 1),
            rz: randRange(rngA, -1, 1),
            wx: randRange(rngA, -3.5, 3.5),
            wy: randRange(rngA, -3.5, 3.5),
            wz: randRange(rngA, -3.5, 3.5),
            delay: (numLayers - 1 - ly) * 0.085 + randRange(rngA, 0, 0.07),
            groundY: 0.4 + sy * 0.45,
            restitution: 0.24,
            drag: 0.22,
          });
        }
      }
      const bakedFragsA = bakeEulerTrack(
        fragSpecsA,
        4.6,
        (st, tSim, acc) => {
          // Gaya dorong gelombang kejut udara di tengah simulasi
          if (tSim > 1.35 && tSim < 2.2) {
            const d = Math.hypot(st.px, st.pz) + 0.4;
            acc.ax += (st.px / d) * 6.4;
            acc.az += (st.pz / d) * 6.4;
            acc.ay += 3.8;
          }
        },
        1 / 240,
        60
      );
    
      // Cincin kejut DATAR + kolom debu (TANPA bola wireframe!)
      const shockRingsA = [];
      for (let i = 0; i < 3; i++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: i === 0 ? '#FFE2B5' : '#D9D3C7',
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.0, 48), rMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.35 + i * 3.8, -10);
        gA.add(ring);
        shockRingsA.push({ mesh: ring, mat: rMat, y0: 0.35 + i * 3.8, delay: i * 0.35 });
      }
    
      const dustPuffsA = [];
      const dustGeoA = new THREE.DodecahedronGeometry(1.0, 1);
      for (let i = 0; i < 34; i++) {
        const dMat = new THREE.MeshStandardMaterial({
          color: i % 3 === 0 ? '#E4C8A2' : '#C8C4BC',
          roughness: 1.0,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const puff = new THREE.Mesh(dustGeoA, dMat);
        gA.add(puff);
        const ang = (i / 34) * Math.PI * 2 + randRange(rngA, -0.3, 0.3);
        dustPuffsA.push({
          mesh: puff,
          mat: dMat,
          ang,
          y0: 1.4 + (i / 34) * 18.0,
          r0: 1.2 + randRange(rngA, 0, 2.2),
          rMax: 4.0 + randRange(rngA, 0, 4.5),
          scale0: 1.1 + randRange(rngA, 0, 1.3),
          delay: randRange(rngA, 0, 0.65),
        });
      }
    
      // Kartu Info Set A
      const cardA = createInfoCard(
        'SKENARIO',
        ['Dunia tanpa beton dalam sekejap', 'Zat kedua terbanyak setelah air'],
        '#FFB35C'
      );
      gA.add(cardA);
    
      function applySetA(t) {
        const active = t >= WINDOWS.A[0] - 0.15 && t <= WINDOWS.A[1] + 0.15;
        gA.visible = active;
        if (!active) return;
    
        applyEnvRig(SET_X.A, '#7FB2E5', '#C2A88B', 1.18, '#FFD8A4', 2.05, [28, 26, 20], '#7FB2E5');
    
        // Ambient bergerak: awan, pohon, burung, mobil
        for (let i = 0; i < cloudsA.length; i++) {
          cloudsA[i].mesh.position.x = cloudsA[i].x0 + t * cloudsA[i].speed;
        }
        for (let i = 0; i < treesA.length; i++) {
          treesA[i].crown.rotation.z = Math.sin(t * 2.1 + treesA[i].phase) * 0.045;
        }
        for (let i = 0; i < birdsA.length; i++) {
          const b = birdsA[i];
          b.root.position.set(b.x0 + t * 1.4, b.y0 + Math.sin(t * 2.0 + b.ph) * 0.45, b.z0 + t * 0.35);
          const flap = Math.sin(t * 8.5 + b.ph) * 0.45;
          b.wL.rotation.z = flap;
          b.wR.rotation.z = -flap;
        }
        for (let i = 0; i < carsA.length; i++) {
          const c = carsA[i];
          c.mesh.position.z = c.z0 + Math.min(t, 2.2) * c.speed;
        }
    
        // Disintegrasi slow-motion menara hero
        const quake = smoothRange(t, 0.9, 1.6) * (1 - smoothRange(t, 1.6, 2.3));
        heroCore.position.x = Math.sin(t * 48) * 0.14 * quake;
        const coreDissolve = smoothRange(t, 1.45, 3.2);
        heroCore.scale.y = Math.max(0.08, 1 - coreDissolve * 0.92);
        heroCore.position.y = 1.5 + 11.0 * heroCore.scale.y;
        heroCoreMat.opacity = 1 - smoothRange(t, 2.2, 3.3);
        heroCore.visible = heroCoreMat.opacity > 0.01;
        heroCrown.material.opacity = 1 - smoothRange(t, 1.35, 2.25);
        heroCrown.visible = heroCrown.material.opacity > 0.01;
    
        // Waktu slow-motion fragmen: melambat pada L1, lalu melesat saat kejutan udara L2 (t > 4.6)
        const rawElapsed = Math.max(0, t - 1.35);
        const slowTime = rawElapsed <= 3.25
          ? rawElapsed * 0.42
          : 3.25 * 0.42 + (rawElapsed - 3.25) * 0.85;
    
        for (let i = 0; i < fragMeshesA.length; i++) {
          const f = fragSpecsA[i];
          const fe = slowTime - f.delay;
          if (fe <= 0) {
            fragMeshesA[i].visible = false;
          } else {
            fragMeshesA[i].visible = true;
            sampleEulerTrack(bakedFragsA, i, fe, fragMeshesA[i]);
          }
        }
    
        // Cincin kejut datar (dua gelombang: saat pecah t=1.55 dan kejutan udara L2 t=4.65)
        for (let i = 0; i < shockRingsA.length; i++) {
          const sr = shockRingsA[i];
          const u1 = clamp01((t - (1.55 + sr.delay)) / 2.2);
          const u2 = clamp01((t - (4.65 + sr.delay * 0.7)) / 2.3);
          const u = u2 > 0 ? u2 : u1;
          const activeWave = (t >= 1.55 + sr.delay && u1 < 1) || (t >= 4.65 + sr.delay * 0.7 && u2 < 1);
          sr.mesh.visible = activeWave;
          if (activeWave) {
            const rad = 2.8 + smooth(u) * (u2 > 0 ? 18.5 : 13.5);
            sr.mesh.scale.set(rad, rad, 1);
            sr.mat.opacity = Math.sin(u * Math.PI) * (u2 > 0 ? 0.68 : 0.55);
          }
        }
    
        // Kolom debu mengepul
        for (let i = 0; i < dustPuffsA.length; i++) {
          const dp = dustPuffsA[i];
          const u = clamp01((t - (1.45 + dp.delay)) / 5.4);
          dp.mesh.visible = u > 0.005;
          if (dp.mesh.visible) {
            const r = lerp(dp.r0, dp.rMax, smooth(u));
            dp.mesh.position.set(
              Math.cos(dp.ang) * r,
              dp.y0 + u * 4.8,
              -10 + Math.sin(dp.ang) * r
            );
            const sc = dp.scale0 * (0.7 + smooth(u) * 1.3);
            dp.mesh.scale.setScalar(sc);
            dp.mat.opacity = Math.sin(clamp01(u * 1.15) * Math.PI) * 0.34;
          }
        }
    
        updateCardBillboard(cardA, t, SET_X.A, cardWindowAlpha(t, 0.0, 7.2, 0.42));
      }
    
      // ==========================================================================
      // SET B (7.8 – 40.0) — PANTHEON, PLAZA SIANG, MAKRO RETAK & RUANG ARSIP 1824/1867
      // Palet: terracotta #C08552, krem #E8DCC4, langit #A8C6E8
      // ==========================================================================
      const rngB = makePrng(202);
      const stoneTexB = makeStonePlazaTex(23);
      const brickTexB = makeRomanBrickTex('#C08552', 31);
      const creamMatB = new THREE.MeshStandardMaterial({ color: '#E8DCC4', roughness: 0.78 });
      const terraMatB = new THREE.MeshStandardMaterial({ map: brickTexB, roughness: 0.86 });
      const roofTileMatB = new THREE.MeshStandardMaterial({ color: '#B4633B', roughness: 0.82 });
      const woodMatB = new THREE.MeshStandardMaterial({ color: '#785234', roughness: 0.85 });
    
      // 1. Plaza berbatu berbatas (lantai pola batu + tepi pagar batu jelas)
      const plazaFloor = new THREE.Mesh(
        new THREE.BoxGeometry(66, 0.5, 58),
        new THREE.MeshStandardMaterial({ map: stoneTexB, roughness: 0.85 })
      );
      plazaFloor.position.set(8, -0.25, -3);
      gB.add(plazaFloor);
    
      // Langkan/batas plaza
      const borderSpecsB = [
        [8, 0.45, 25.5, 66, 0.9, 1.0],
        [8, 0.45, -31.5, 66, 0.9, 1.0],
        [-24.5, 0.45, -3, 1.0, 0.9, 58],
      ];
      borderSpecsB.forEach(([bx, by, bz, bw, bh, bd]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), creamMatB);
        b.position.set(bx, by, bz);
        gB.add(b);
      });
    
      // 2. Backdrop langit siang Romawi TERANG #A8C6E8 + perbukitan & akuaduk (4 sisi enclosure)
      const skyTexB = makeSkyBackdropTex(
        '#89B5E2',
        '#A8C6E8',
        '#E8DCC4',
        { x: 0.25, y: 0.28, r: 0.42, core: 'rgba(255,253,240,0.92)', halo: 'rgba(255,235,190,0.38)', cloudColor: 'rgba(255,255,255,0.68)' },
        { type: 'hills', farColor: '#8CA3BC', nearColor: '#B59B7D' },
        209
      );
      const skyMatB = new THREE.MeshBasicMaterial({ map: skyTexB, side: THREE.DoubleSide });
      [
        [8, 26, -42, 130, 62, 0],
        [-34, 26, -4, 110, 62, Math.PI / 2],
        [54, 26, -4, 110, 62, -Math.PI / 2],
        [8, 26, 36, 130, 62, Math.PI],
      ].forEach(([sx, sy, sz, sw, sh, ry]) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), skyMatB);
        p.position.set(sx, sy, sz);
        p.rotation.y = ry;
        gB.add(p);
      });
    
      // 3. Deretan bangunan bata Romawi membingkai plaza kiri, belakang, dan depan
      const buildRomanHouse = (x, z, w, h, d, rotY = 0) => {
        const hg = new THREE.Group();
        hg.position.set(x, 0, z);
        hg.rotation.y = rotY;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), terraMatB);
        wall.position.y = h * 0.5;
        hg.add(wall);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.42, d + 0.5), creamMatB);
        cornice.position.y = h + 0.15;
        hg.add(cornice);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.6, 4), roofTileMatB);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
        roof.position.y = h + 1.65;
        hg.add(roof);
        // Jendela gelap berbingkai krem
        const winMat = new THREE.MeshStandardMaterial({ color: '#453428', roughness: 0.9 });
        for (let i = -1; i <= 1; i++) {
          const wf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.7, 0.18), creamMatB);
          wf.position.set(i * (w * 0.27), h * 0.6, d * 0.5 + 0.04);
          const wg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, 0.22), winMat);
          wg.position.set(i * (w * 0.27), h * 0.6, d * 0.5 + 0.06);
          hg.add(wf, wg);
        }
        gB.add(hg);
      };
      // Sisi kiri (-X)
      buildRomanHouse(-19.5, -18, 7.5, 9.2, 10.0, Math.PI / 2);
      buildRomanHouse(-19.5, -4, 7.5, 8.2, 10.5, Math.PI / 2);
      buildRomanHouse(-19.5, 10, 7.5, 9.6, 10.5, Math.PI / 2);
      // Sisi belakang (-Z)
      buildRomanHouse(-12, -28.5, 11.5, 8.8, 7.0, 0);
      buildRomanHouse(16, -28.5, 11.5, 9.4, 7.0, 0);
      buildRomanHouse(29, -25.5, 10.0, 8.4, 7.5, -0.2);
      // Sisi depan (+Z) framing
      buildRomanHouse(-8, 22.0, 12.0, 7.6, 6.5, Math.PI);
      buildRomanHouse(10, 22.5, 12.0, 7.2, 6.5, Math.PI);
      buildRomanHouse(26, 21.5, 10.5, 8.0, 6.5, Math.PI);
    
      // 4. Tenda pasar Romawi (4 tenda) + umbul-umbul berkibar + obelisk kecil + air mancur + pohon sipres
      const pennantsB = [];
      const tentColors = ['#C08552', '#B7553B', '#D4A55D', '#A96643'];
      [
        [-12.5, 6.0, 0.2],
        [-12.0, 14.5, 0.1],
        [22.5, -16.5, -0.35],
        [5.5, 15.8, Math.PI],
      ].forEach(([tx, tz, ry], idx) => {
        const tg = new THREE.Group();
        tg.position.set(tx, 0, tz);
        tg.rotation.y = ry;
        [[-1.6, -1.1], [1.6, -1.1], [-1.6, 1.1], [1.6, 1.1]].forEach(([px, pz]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.7, 6), woodMatB);
          post.position.set(px, 1.35, pz);
          tg.add(post);
        });
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(3.7, 0.14, 2.7),
          new THREE.MeshStandardMaterial({ color: tentColors[idx], roughness: 0.9 })
        );
        awning.position.set(0, 2.75, 0);
        awning.rotation.x = 0.14;
        tg.add(awning);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.95, 0.9), woodMatB);
        counter.position.set(0, 0.48, 0.45);
        tg.add(counter);
        // Amfora tanah liat di kios
        for (let a = 0; a < 3; a++) {
          const amph = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 8, 8),
            new THREE.MeshStandardMaterial({ color: '#C67B49', roughness: 0.85 })
          );
          amph.scale.set(0.85, 1.45, 0.85);
          amph.position.set(-0.9 + a * 0.85, 1.25, 0.45);
          tg.add(amph);
        }
        const pen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 0.34),
          new THREE.MeshStandardMaterial({ color: '#E8DCC4', side: THREE.DoubleSide })
        );
        pen.position.set(1.9, 3.05, 0);
        tg.add(pen);
        pennantsB.push({ mesh: pen, ph: idx * 1.5 });
        gB.add(tg);
      });
    
      // Tiang Obelisk kecil di tengah plaza (local 14.5, 0, 1.0)
      const obeliskGrp = new THREE.Group();
      obeliskGrp.position.set(14.5, 0, 1.0);
      const obBase1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.6, 2.8), creamMatB);
      obBase1.position.y = 0.3;
      const obBase2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 1.9), creamMatB);
      obBase2.position.y = 1.2;
      const obShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.62, 6.2, 4),
        new THREE.MeshStandardMaterial({ color: '#D7C3A5', roughness: 0.7 })
      );
      obShaft.rotation.y = Math.PI / 4;
      obShaft.position.y = 4.9;
      const obTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.85, 4),
        new THREE.MeshStandardMaterial({ color: '#E6BD6A', metalness: 0.45, roughness: 0.35 })
      );
      obTip.rotation.y = Math.PI / 4;
      obTip.position.y = 8.4;
      obeliskGrp.add(obBase1, obBase2, obShaft, obTip);
      gB.add(obeliskGrp);
    
      // Kolam air mancur beriak di plaza (local 8.0, 0, 8.5)
      const fountainGrp = new THREE.Group();
      fountainGrp.position.set(8.0, 0, 8.5);
      const fRim = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.72, 24, 1, true), creamMatB);
      fRim.position.y = 0.36;
      const fRimTop = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.18, 8, 24), creamMatB);
      fRimTop.rotation.x = Math.PI / 2;
      fRimTop.position.y = 0.72;
      const fWaterMat = new THREE.MeshStandardMaterial({ color: '#5DA6D6', roughness: 0.18, metalness: 0.15 });
      const fWater = new THREE.Mesh(new THREE.CircleGeometry(2.75, 24), fWaterMat);
      fWater.rotation.x = -Math.PI / 2;
      fWater.position.y = 0.58;
      const fSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.6, 12), creamMatB);
      fSpout.position.y = 0.8;
      const fJet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.35, 1.35, 10),
        new THREE.MeshBasicMaterial({ color: '#DDF2FF', transparent: true, opacity: 0.65 })
      );
      fJet.position.y = 2.05;
      fountainGrp.add(fRim, fRimTop, fWater, fSpout, fJet);
      gB.add(fountainGrp);
    
      // Pohon sipres di pinggir plaza
      const treesB = [];
      [
        [-14.5, -18.5], [-14.5, -1.5], [14.5, -21.5], [22.0, -21.0], [22.5, 16.0], [-4.0, 16.5],
      ].forEach(([tx, tz], i) => {
        const tr = addSimpleTree(gB, tx, 0, tz, 1.15 + (i % 2) * 0.2, '#4F7A48', '#6B4F37', 'cypress');
        treesB.push({ crown: tr.crown, ph: i * 1.2 });
      });
    
      // Awan siang bergerak & burung layang-layang Set B
      const cloudsB = [];
      const cloudMatB = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.74 });
      for (let i = 0; i < 6; i++) {
        const cg = new THREE.Group();
        const x0 = -24 + i * 14;
        cg.position.set(x0, 27 + (i % 2) * 3.5, -34 - (i % 3) * 3);
        for (let p = 0; p < 3; p++) {
          const pf = new THREE.Mesh(new THREE.SphereGeometry(2.2 + p * 0.3, 10, 8), cloudMatB);
          pf.scale.set(2.0, 0.55, 0.7);
          pf.position.set((p - 1) * 2.5, (p % 2) * 0.4, 0);
          cg.add(pf);
        }
        gB.add(cg);
        cloudsB.push({ mesh: cg, x0, speed: 0.35 + (i % 3) * 0.12 });
      }
    
      // 5. PANTHEON (sumbu kubah di local 0, 0, -14; kubah lathe cutaway terbuka menghadap +X)
      const pantheonGrp = new THREE.Group();
      pantheonGrp.position.set(0, 0, -14);
      gB.add(pantheonGrp);
    
      const R_OUT = 10.2;
      const R_IN = 8.9;
      const H_DRUM = 9.4;
      // LatheGeometry: phi = PI/2 adalah +X. Buka sektor lebar 115 derajat berpusat di +X:
      // Terbuka pada [0.18*PI, 0.82*PI], padat pada [0.82*PI, 2.18*PI] (phiLength = 1.36*PI)
      const PHI_START = 0.82 * Math.PI;
      const PHI_LEN = 1.36 * Math.PI;
    
      const domePts = [];
      // Profil luar naik dari dasar hingga bibir okulus
      domePts.push(new THREE.Vector2(R_OUT, 0));
      domePts.push(new THREE.Vector2(R_OUT, H_DRUM));
      const arcSteps = 18;
      for (let i = 1; i <= arcSteps; i++) {
        const a = (i / arcSteps) * (Math.PI * 0.42);
        const r = lerp(R_OUT, 2.4, 1 - Math.cos(a));
        const y = H_DRUM + Math.sin(a) * 8.6;
        domePts.push(new THREE.Vector2(r, y));
      }
      // Bibir okulus & profil dalam turun kembali ke lantai
      for (let i = arcSteps; i >= 0; i--) {
        const a = (i / arcSteps) * (Math.PI * 0.42);
        const r = lerp(R_IN, 2.0, 1 - Math.cos(a));
        const y = H_DRUM + Math.sin(a) * 7.8;
        domePts.push(new THREE.Vector2(r, y));
      }
      domePts.push(new THREE.Vector2(R_IN, 0));
      domePts.push(new THREE.Vector2(R_OUT, 0));
    
      const domeGeo = new THREE.LatheGeometry(domePts, 42, PHI_START, PHI_LEN);
      const domeMat = new THREE.MeshStandardMaterial({
        color: '#D8C6AC',
        roughness: 0.84,
        side: THREE.DoubleSide,
      });
      const pantheonShell = new THREE.Mesh(domeGeo, domeMat);
      pantheonGrp.add(pantheonShell);
    
      // Sabuk bata terakota eksterior drum Pantheon
      const bandMat = new THREE.MeshStandardMaterial({ color: '#C08552', roughness: 0.85, side: THREE.DoubleSide });
      [3.1, 6.4, 9.2].forEach((by) => {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(R_OUT + 0.14, R_OUT + 0.14, 0.48, 36, 1, true, PHI_START, PHI_LEN),
          bandMat
        );
        band.position.y = by;
        pantheonGrp.add(band);
      });
    
      // Lantai marmer interior Pantheon
      const panFloor = new THREE.Mesh(
        new THREE.CircleGeometry(R_IN + 0.1, 36),
        new THREE.MeshStandardMaterial({ map: stoneTexB, color: '#EFE5D1', roughness: 0.55 })
      );
      panFloor.rotation.x = -Math.PI / 2;
      panFloor.position.y = 0.08;
      pantheonGrp.add(panFloor);
    
      // Kolom Korintus interior sepanjang dinding lengkung padat
      const colMat = new THREE.MeshStandardMaterial({ color: '#E8DCC4', roughness: 0.62 });
      const capMat = new THREE.MeshStandardMaterial({ color: '#D4B483', roughness: 0.55 });
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9;
        const phi = PHI_START + u * PHI_LEN;
        const cx = Math.sin(phi) * (R_IN - 0.85);
        const cz = Math.cos(phi) * (R_IN - 0.85);
        const col = new THREE.Group();
        col.position.set(cx, 0.08, cz);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.95), creamMatB);
        plinth.position.y = 0.27;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.6, 12), colMat);
        shaft.position.y = 4.35;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.34, 0.65, 12), capMat);
        cap.position.y = 8.4;
        col.add(plinth, shaft, cap);
        pantheonGrp.add(col);
      }
    
      // Dressing interior (orkestrator): relung dinding + patung perunggu + altar pusat + medali lantai
      {
        const nicheMat = new THREE.MeshStandardMaterial({ color: '#7A5C3E', roughness: 0.7 });
        const nicheInMat = new THREE.MeshStandardMaterial({ color: '#B4622D', roughness: 0.75 });
        const bronzeMat = new THREE.MeshStandardMaterial({ color: '#8A6B42', roughness: 0.45, metalness: 0.35 });
        for (let i = 0; i < 7; i++) {
          const phi = PHI_START + ((i + 1) / 8) * PHI_LEN;
          const nx = Math.sin(phi) * (R_IN - 0.22);
          const nz = Math.cos(phi) * (R_IN - 0.22);
          const niche = new THREE.Group();
          niche.position.set(nx, 0.08, nz);
          niche.rotation.y = phi;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 5.0, 0.34), nicheMat);
          frame.position.y = 2.9;
          const inner = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.1, 0.4), nicheInMat);
          inner.position.y = 2.75;
          const sill = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.5), capMat);
          sill.position.y = 0.35;
          niche.add(frame, inner, sill);
          pantheonGrp.add(niche);
        }
        for (let i = 0; i < 4; i++) {
          const phi = PHI_START + (0.16 + i * 0.225) * PHI_LEN;
          const sx = Math.sin(phi) * (R_IN - 2.6);
          const sz = Math.cos(phi) * (R_IN - 2.6);
          const st = new THREE.Group();
          st.position.set(sx, 0.08, sz);
          st.rotation.y = phi + Math.PI;
          const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), creamMatB);
          pl.position.y = 0.35;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 1.9, 10), bronzeMat);
          body.position.y = 1.65;
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), bronzeMat);
          head.position.y = 2.85;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.16), bronzeMat);
          arm.position.set(0.18, 2.15, 0.1);
          arm.rotation.z = -0.5;
          st.add(pl, body, head, arm);
          pantheonGrp.add(st);
        }
        const altar = new THREE.Group();
        altar.position.set(-0.9, 0.08, -0.6);
        const aBase = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.85, 0.75, 20), creamMatB);
        aBase.position.y = 0.37;
        const aSlab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 1.5), capMat);
        aSlab.position.y = 0.92;
        const aBlock = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.15, 0.7), bronzeMat);
        aBlock.position.y = 1.67;
        altar.add(aBase, aSlab, aBlock);
        pantheonGrp.add(altar);
        const medallion = new THREE.Mesh(
          new THREE.RingGeometry(2.2, 3.4, 36),
          new THREE.MeshStandardMaterial({ color: '#B4622D', roughness: 0.8 })
        );
        medallion.rotation.x = -Math.PI / 2;
        medallion.position.set(-0.9, 0.12, -0.6);
        pantheonGrp.add(medallion);
      }

      // Kaset/cincin kubah interior (coffered rings)
      for (let r = 0; r < 4; r++) {
        const a = 0.18 + r * 0.28;
        const rad = lerp(R_IN - 0.15, 2.3, 1 - Math.cos(a));
        const yy = H_DRUM + Math.sin(a) * 7.7;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(rad, 0.16, 6, 36, PHI_LEN),
          new THREE.MeshStandardMaterial({ color: '#C9B393', roughness: 0.8 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.rotation.z = -(PHI_START - Math.PI / 2);
        ring.position.y = yy;
        pantheonGrp.add(ring);
      }
    
      // Berkas cahaya okulus dari lubang kubah + partikel debu bercahaya
      const oculusBeamMat = new THREE.MeshBasicMaterial({
        color: '#FFF4D2',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const oculusBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 4.4, 17.6, 24, 1, true), oculusBeamMat);
      oculusBeam.position.set(-1.3, 8.9, -0.8);
      oculusBeam.rotation.z = 0.14;
      oculusBeam.rotation.x = -0.08;
      pantheonGrp.add(oculusBeam);
    
      const oculusSpot = new THREE.Mesh(
        new THREE.CircleGeometry(4.1, 24),
        new THREE.MeshBasicMaterial({ color: '#FFF6D8', transparent: true, opacity: 0.42, depthWrite: false })
      );
      oculusSpot.rotation.x = -Math.PI / 2;
      oculusSpot.position.set(-2.5, 0.12, -1.5);
      pantheonGrp.add(oculusSpot);
    
      const oculusLight = new THREE.PointLight('#FFE8B8', 2.4, 24, 1.5);
      oculusLight.position.set(-1.2, 11.5, -0.8);
      pantheonGrp.add(oculusLight);
    
      // Portiko depan Pantheon menghadap +Z (di tepi lengkung padat sekitar z = +10.2)
      const portico = new THREE.Group();
      portico.position.set(-1.8, 0, 10.6);
      const pFloor = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.55, 5.2), creamMatB);
      pFloor.position.y = 0.27;
      portico.add(pFloor);
      for (let i = 0; i < 6; i++) {
        const cx = -4.5 + i * 1.8;
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 7.6, 10), colMat);
        sh.position.set(cx, 4.35, 1.8);
        portico.add(sh);
      }
      const entab = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.25, 5.4), creamMatB);
      entab.position.y = 8.75;
      portico.add(entab);
      // Pedimen segitiga
      const pedShape = new THREE.Shape();
      pedShape.moveTo(-5.8, 0);
      pedShape.lineTo(5.8, 0);
      pedShape.lineTo(0, 2.9);
      pedShape.closePath();
      const pediment = new THREE.Mesh(
        new THREE.ExtrudeGeometry(pedShape, { depth: 5.2, bevelEnabled: false }),
        creamMatB
      );
      pediment.position.set(0, 9.35, -2.6);
      portico.add(pediment);
      pantheonGrp.add(portico);
    
      // 6. BEAT MAKRO RETAK MENYEMBUH DI MEJA BATU DI PLAZA (local 18, 0, 10)
      const testTableGrp = new THREE.Group();
      testTableGrp.position.set(18.0, 0, 10.0);
      gB.add(testTableGrp);
    
      const tLegL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 1.65), creamMatB);
      tLegL.position.set(-1.35, 0.72, 0);
      const tLegR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 1.65), creamMatB);
      tLegR.position.set(1.35, 0.72, 0);
      const tTop = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.24, 2.25, 2, 0.05), creamMatB);
      tTop.position.y = 1.54;
      testTableGrp.add(tLegL, tLegR, tTop);
    
      // Lempeng uji beton Romawi terbelah retak di tengah meja
      const concTex = makeConcreteTex('#BFB6A4', 41);
      const slabMat = new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.88 });
      const slabLeft = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.32, 1.42, 2, 0.03), slabMat);
      slabLeft.position.set(-0.64, 1.82, 0);
      const slabRight = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.32, 1.42, 2, 0.03), slabMat);
      slabRight.position.set(0.64, 1.82, 0);
      const crackBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.2, 1.38),
        new THREE.MeshStandardMaterial({ color: '#3B342B', roughness: 0.95 })
      );
      crackBase.position.set(0, 1.74, 0);
      testTableGrp.add(slabLeft, slabRight, crackBase);
    
      // Tetes air hujan meresap ke retakan & kristal kalsit putih tumbuh menyembuhkan retak
      const waterDropsB = [];
      const dropMatB = new THREE.MeshStandardMaterial({ color: '#78C6F2', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 8; i++) {
        const dr = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dropMatB);
        dr.scale.set(0.8, 1.35, 0.8);
        testTableGrp.add(dr);
        waterDropsB.push({ mesh: dr, z: -0.52 + i * 0.15, ph: i * 0.32 });
      }
    
      const calciteCrystals = [];
      const calciteMat = new THREE.MeshStandardMaterial({
        color: '#FBF7EE',
        emissive: '#FFE4A8',
        emissiveIntensity: 0.25,
        roughness: 0.42,
      });
      for (let i = 0; i < 16; i++) {
        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), calciteMat);
        const zPos = -0.62 + (i / 15) * 1.24;
        cr.position.set((i % 2 === 0 ? -0.025 : 0.025), 1.82, zPos);
        cr.scale.setScalar(0.001);
        testTableGrp.add(cr);
        calciteCrystals.push({ mesh: cr, delay: (i / 16) * 0.55 });
      }
    
      // Properti samping lempeng: mangkuk abu pozzolan & cetok logam
      const ashBowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.22, 0.22, 12),
        new THREE.MeshStandardMaterial({ color: '#B46842', roughness: 0.85 })
      );
      ashBowl.position.set(-1.52, 1.77, 0.52);
      const ashMound = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#6E645D', roughness: 0.96 })
      );
      ashMound.scale.set(1, 0.45, 1);
      ashMound.position.set(-1.52, 1.88, 0.52);
      const trowelBlade = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.42, 4),
        new THREE.MeshStandardMaterial({ color: '#9BA4AD', metalness: 0.65, roughness: 0.35 })
      );
      trowelBlade.rotation.x = Math.PI / 2;
      trowelBlade.scale.set(1, 1, 0.12);
      trowelBlade.position.set(1.48, 1.7, 0.38);
      testTableGrp.add(ashBowl, ashMound, trowelBlade);
    
      // 7. RUANG ARSIP 1824 / 1867 BERDINDING MENEMPEL DI SISI TIMUR PLAZA
      // Area ruang: local X=[27..43], Z=[-6..10], Y=[0..8.2]; pintu masuk dari plaza di X=27, Z=2
      const archRoom = new THREE.Group();
      archRoom.position.set(35.0, 0, 2.0); // pusat ruangan di local (35, 0, 2) => world (155, 0, 2)
      gB.add(archRoom);
    
      const arFloorMat = new THREE.MeshStandardMaterial({ color: '#B87C52', roughness: 0.82 });
      const arWallMat = new THREE.MeshStandardMaterial({ map: brickTexB, color: '#D6A578', roughness: 0.86 });
      const arPlasterMat = new THREE.MeshStandardMaterial({ color: '#E8DCC4', roughness: 0.85 });
    
      // Item 1: Lantai ruangan arsip berbatas
      const arFloor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 16), arFloorMat);
      arFloor.position.y = 0.15;
      archRoom.add(arFloor);
    
      // Item 2: Plafon berbalok kayu (menutup atas agar tidak ada ruang kosong)
      const arCeil = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.4, 16.2), arPlasterMat);
      arCeil.position.y = 8.0;
      archRoom.add(arCeil);
      for (let b = -6; b <= 6; b += 3) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.42, 0.38), woodMatB);
        beam.position.set(0, 7.62, b);
        archRoom.add(beam);
      }
    
      // Item 3: Dinding Barat (-X, x=-8) dengan PINTU TERBUKA menghadap plaza (lebar 4.8, tinggi 5.8)
      const wWestL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.0, 5.6), arWallMat);
      wWestL.position.set(-8, 4.0, -5.2);
      const wWestR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.0, 5.6), arWallMat);
      wWestR.position.set(-8, 4.0, 5.2);
      const wWestTop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 4.8), arWallMat);
      wWestTop.position.set(-8, 6.9, 0);
      const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 5.2), creamMatB);
      doorFrameTop.position.set(-8, 5.8, 0);
      archRoom.add(wWestL, wWestR, wWestTop, doorFrameTop);
    
      // Dinding Timur (+X, x=+8) dengan jendela lengkung keluar besar
      const wEastL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.0, 5.6), arWallMat);
      wEastL.position.set(8, 4.0, -5.2);
      const wEastR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.0, 5.6), arWallMat);
      wEastR.position.set(8, 4.0, 5.2);
      const wEastTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 4.8), arWallMat);
      wEastTop.position.set(8, 6.8, 0);
      const wEastBot = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.5, 4.8), arWallMat);
      wEastBot.position.set(8, 0.75, 0);
      archRoom.add(wEastL, wEastR, wEastTop, wEastBot);
    
      // Item 4: Dinding Utara (-Z, z=-8) berjendela cahaya + berkas sinar masuk
      const wNorthL = new THREE.Mesh(new THREE.BoxGeometry(5.5, 8.0, 0.6), arWallMat);
      wNorthL.position.set(-5.25, 4.0, -8);
      const wNorthR = new THREE.Mesh(new THREE.BoxGeometry(5.5, 8.0, 0.6), arWallMat);
      wNorthR.position.set(5.25, 4.0, -8);
      const wNorthTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.2, 0.6), arWallMat);
      wNorthTop.position.set(0, 6.9, -8);
      const wNorthBot = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.2, 0.6), arWallMat);
      wNorthBot.position.set(0, 1.1, -8);
      const winGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.8, 3.6),
        new THREE.MeshBasicMaterial({ color: '#FFF7E4', side: THREE.DoubleSide })
      );
      winGlow.position.set(0, 4.0, -7.85);
      const winRay = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 8.5),
        new THREE.MeshBasicMaterial({ color: '#FFF1CE', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      winRay.position.set(0, 3.1, -4.4);
      winRay.rotation.x = -0.68;
      archRoom.add(wNorthL, wNorthR, wNorthTop, wNorthBot, winGlow, winRay);
    
      // Dinding Selatan (+Z, z=+8) penuh
      const wSouth = new THREE.Mesh(new THREE.BoxGeometry(16.0, 8.0, 0.6), arWallMat);
      wSouth.position.set(0, 4.0, 8);
      archRoom.add(wSouth);
    
      // Item 5 & 6: Dua rak buku kayu besar penuh buku & gulungan perkamen
      const bookColors = ['#8F3B2E', '#3A5870', '#5B6B42', '#9C7A3C', '#6E4B3B', '#B89D72'];
      const buildBookshelf = (bx, bz, rotY) => {
        const sg = new THREE.Group();
        sg.position.set(bx, 0.3, bz);
        sg.rotation.y = rotY;
        const back = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.2, 0.18), woodMatB);
        back.position.set(0, 2.6, -0.35);
        sg.add(back);
        [-2.25, 2.25].forEach((sx) => {
          const side = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.2, 0.85), woodMatB);
          side.position.set(sx, 2.6, 0);
          sg.add(side);
        });
        for (let row = 0; row < 5; row++) {
          const ry = 0.25 + row * 1.12;
          const plank = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.84), woodMatB);
          plank.position.set(0, ry, 0);
          sg.add(plank);
          if (row < 4) {
            for (let bk = 0; bk < 12; bk++) {
              const bh = 0.55 + (bk % 3) * 0.14;
              const book = new THREE.Mesh(
                new THREE.BoxGeometry(0.28, bh, 0.52),
                new THREE.MeshStandardMaterial({ color: bookColors[(row * 5 + bk) % bookColors.length], roughness: 0.8 })
              );
              book.position.set(-1.95 + bk * 0.35, ry + 0.06 + bh * 0.5, 0.04);
              sg.add(book);
            }
          }
        }
        archRoom.add(sg);
      };
      buildBookshelf(-3.2, 7.1, Math.PI);
      buildBookshelf(3.2, 7.1, Math.PI);
      buildBookshelf(5.0, -7.1, 0);
    
      // Item 7: Meja kerja arsip besar di tengah ruangan (local 0.5, 0, 0 => world 155.5, 0, 2)
      const desk = new THREE.Group();
      desk.position.set(0.5, 0.3, 0);
      const dTop = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.18, 5.4, 2, 0.04), woodMatB);
      dTop.position.y = 1.45;
      desk.add(dTop);
      [[-1.05, -2.35], [1.05, -2.35], [-1.05, 2.35], [1.05, 2.35]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.45, 0.22), woodMatB);
        leg.position.set(lx, 0.72, lz);
        desk.add(leg);
      });
      archRoom.add(desk);
    
      // Item 8: Display 1824 SEMEN PORTLAND (sisi utara meja, z = -1.2)
      const sheet1824 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.45, 1.1),
        new THREE.MeshStandardMaterial({
          map: makePatentSheetTex('1824', 'SEMEN PORTLAND', 'Joseph Aspdin — Paten Inggris', 'kiln'),
          roughness: 0.75,
        })
      );
      sheet1824.position.set(0.55, 2.48, -1.25);
      sheet1824.rotation.y = -Math.PI / 2;
      archRoom.add(sheet1824);
    
      const stand1824 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.5), woodMatB);
      stand1824.position.set(0.64, 2.46, -1.25);
      archRoom.add(stand1824);
    
      // Miniatur tanur semen + toples bubuk semen 1824
      const miniKiln = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.36, 0.78, 12),
        new THREE.MeshStandardMaterial({ color: '#9E5436', roughness: 0.85 })
      );
      miniKiln.position.set(-0.08, 2.22, -1.65);
      const kilnGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#FF9838' })
      );
      kilnGlow.position.set(-0.28, 2.02, -1.65);
      const cementJar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.45, 12),
        new THREE.MeshStandardMaterial({ color: '#9DA5AC', roughness: 0.6 })
      );
      cementJar.position.set(-0.12, 2.06, -0.78);
      archRoom.add(miniKiln, kilnGlow, cementJar);
    
      // Item 9: Display 1867 BETON BERTULANG (sisi selatan meja, z = +1.2)
      const sheet1867 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.45, 1.1),
        new THREE.MeshStandardMaterial({
          map: makePatentSheetTex('1867', 'BETON BERTULANG', 'Joseph Monier — Baja + Beton', 'rebar'),
          roughness: 0.75,
        })
      );
      sheet1867.position.set(0.55, 2.48, 1.15);
      sheet1867.rotation.y = -Math.PI / 2;
      archRoom.add(sheet1867);
    
      const stand1867 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.5), woodMatB);
      stand1867.position.set(0.64, 2.46, 1.15);
      archRoom.add(stand1867);
    
      // Model balok cutaway beton bertulang dengan jaring baja berkilau
      const rebarModel = new THREE.Group();
      rebarModel.position.set(-0.1, 2.05, 1.15);
      const concBlock = new THREE.Mesh(
        new RoundedBoxGeometry(0.58, 0.44, 0.85, 2, 0.04),
        new THREE.MeshStandardMaterial({ color: '#9DA4AB', roughness: 0.85 })
      );
      concBlock.position.z = 0.25;
      rebarModel.add(concBlock);
      const steelMat = new THREE.MeshStandardMaterial({ color: '#586A7D', metalness: 0.78, roughness: 0.28 });
      for (let r = -1; r <= 1; r++) {
        const barZ = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 8), steelMat);
        barZ.rotation.x = Math.PI / 2;
        barZ.position.set(r * 0.16, 0.08, -0.1);
        const barZ2 = barZ.clone();
        barZ2.position.y = -0.08;
        rebarModel.add(barZ, barZ2);
      }
      for (let c = 0; c < 4; c++) {
        const stir = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.018, 6, 12), steelMat);
        stir.position.set(0, 0, -0.62 + c * 0.22);
        rebarModel.add(stir);
      }
      archRoom.add(rebarModel);
    
      // Item 10: Lampu meja kuningan hangat (sumber cahaya termotivasi di dalam Ruang Arsip)
      const lampGrp = new THREE.Group();
      lampGrp.position.set(0.15, 1.84, -0.05);
      const lampBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.28, 0.12, 12),
        new THREE.MeshStandardMaterial({ color: '#C89B4B', metalness: 0.65, roughness: 0.35 })
      );
      const lampStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: '#C89B4B', metalness: 0.65, roughness: 0.35 })
      );
      lampStem.position.y = 0.35;
      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.26, 12, 1, true),
        new THREE.MeshStandardMaterial({ color: '#2F6E4E', roughness: 0.4, side: THREE.DoubleSide })
      );
      lampShade.position.y = 0.68;
      const lampBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#FFE8A6' })
      );
      lampBulb.position.y = 0.56;
      lampGrp.add(lampBase, lampStem, lampShade, lampBulb);
      archRoom.add(lampGrp);
    
      const archiveLight = new THREE.PointLight('#FFDFAA', 3.2, 18, 1.4);
      archiveLight.position.set(-0.6, 3.8, 0.0);
      archRoom.add(archiveLight);
    
      // Item 11: Kursi baca kayu
      const chair = new THREE.Group();
      chair.position.set(-1.6, 0.3, 0.4);
      chair.rotation.y = 0.35;
      const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.95), woodMatB);
      chSeat.position.y = 0.9;
      const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.95), woodMatB);
      chBack.position.set(-0.42, 1.45, 0);
      [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), woodMatB);
        leg.position.set(lx, 0.45, lz);
        chair.add(leg);
      });
      chair.add(chSeat, chBack);
      archRoom.add(chair);
    
      // Item 12: Papan lukis/easel arsitektur di sudut belakang
      const easel = new THREE.Group();
      easel.position.set(4.8, 0.3, -4.6);
      easel.rotation.y = -0.55;
      const eBoard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.1), arPlasterMat);
      eBoard.position.set(0, 2.4, 0);
      eBoard.rotation.x = -0.12;
      [-0.7, 0.7].forEach((ex) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.2, 0.1), woodMatB);
        leg.position.set(ex, 1.6, 0.1);
        easel.add(leg);
      });
      easel.add(eBoard);
      archRoom.add(easel);
    
      // Item 13: Guci terakota & keranjang gulungan cetak biru
      const urn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.32, 1.35, 12),
        new THREE.MeshStandardMaterial({ color: '#C08552', roughness: 0.82 })
      );
      urn.position.set(-5.6, 0.98, -5.4);
      archRoom.add(urn);
      for (let s = 0; s < 4; s++) {
        const scr = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8),
          new THREE.MeshStandardMaterial({ color: '#F2E7CE', roughness: 0.8 })
        );
        scr.position.set(-5.6 + (s - 1.5) * 0.1, 1.55, -5.4 + (s % 2) * 0.12);
        scr.rotation.z = (s - 1.5) * 0.12;
        archRoom.add(scr);
      }
    
      // Item 14: Lampu gantung besi tempa dari balok plafon
      const pendantRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6), poleMat);
      pendantRod.position.set(0, 6.5, 0);
      const pendantRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 16), poleMat);
      pendantRing.rotation.x = Math.PI / 2;
      pendantRing.position.set(0, 5.45, 0);
      archRoom.add(pendantRod, pendantRing);
    
      // Kartu Info Set B
      const cardB = createInfoCard(
        'BETON ROMAWI',
        ['Pantheon 126 M, kokoh 1.900 tahun', 'Semen 1824 & beton bertulang 1867'],
        '#E0A458'
      );
      gB.add(cardB);
    
      function applySetB(t) {
        const active = t >= WINDOWS.B[0] - 0.15 && t <= WINDOWS.B[1] + 0.15;
        gB.visible = active;
        if (!active) return;
    
        const tb = t - WINDOWS.B[0];
        // Cahaya siang Romawi cerah; sedikit lebih hangat saat masuk Ruang Arsip (t > 33)
        const inArch = smoothRange(t, 33.2, 35.0);
        applyEnvRig(
          SET_X.B,
          '#A8C6E8',
          '#C9B090',
          lerp(1.22, 0.88, inArch),
          '#FFF3D6',
          lerp(1.95, 1.35, inArch),
          [22, 36, 18],
          '#A8C6E8'
        );
    
        // Ambient bergerak: awan, umbul-umbul tenda, sipres, riak air mancur, berkas okulus
        for (let i = 0; i < cloudsB.length; i++) {
          cloudsB[i].mesh.position.x = cloudsB[i].x0 + tb * cloudsB[i].speed;
        }
        for (let i = 0; i < pennantsB.length; i++) {
          pennantsB[i].mesh.rotation.y = Math.sin(t * 3.8 + pennantsB[i].ph) * 0.28;
        }
        for (let i = 0; i < treesB.length; i++) {
          treesB[i].crown.rotation.z = Math.sin(t * 1.7 + treesB[i].ph) * 0.032;
        }
        fJet.scale.y = 0.92 + Math.sin(t * 7.5) * 0.12;
        oculusBeamMat.opacity = 0.22 + Math.sin(t * 1.3) * 0.035;
    
        // Beat L5 Makro retak menyembuh (t = 24.4 .. 29.5)
        const rainPhase = smoothRange(t, 24.6, 25.4) * (1 - smoothRange(t, 27.2, 28.0));
        for (let i = 0; i < waterDropsB.length; i++) {
          const wd = waterDropsB[i];
          const cyc = ((t * 1.35 + wd.ph) % 1);
          wd.mesh.visible = rainPhase > 0.02;
          if (wd.mesh.visible) {
            wd.mesh.position.set(Math.sin(i * 2.1) * 0.04, lerp(2.85, 1.82, cyc), wd.z);
            wd.mesh.scale.setScalar(0.85 * rainPhase);
          }
        }
        const healProg = smoothRange(t, 25.8, 28.9);
        for (let i = 0; i < calciteCrystals.length; i++) {
          const cc = calciteCrystals[i];
          const u = clamp01((healProg - cc.delay) / 0.45);
          const sc = 0.001 + smooth(u) * 1.25;
          cc.mesh.scale.set(sc * 1.15, sc * 1.05, sc * 1.35);
        }
        calciteMat.emissiveIntensity = 0.18 + Math.sin(clamp01((t - 25.8) / 3.2) * Math.PI) * 0.65;
    
        // Sorot halus model 1867 & tanur 1824 di ruang arsip
        kilnGlow.scale.setScalar(0.9 + Math.sin(t * 9.0) * 0.18);
        rebarModel.rotation.y = Math.sin(t * 0.7) * 0.14;
    
        updateCardBillboard(cardB, t, SET_X.B, cardWindowAlpha(t, 9.8, 38.6, 0.45));
      }
    
          // ==========================================================================
      // SET C (40.0 – 64.7) — LANSKAP LEMBAH TERANG: DESA, JURANG RUNTUH & HOOVER
      // Palet siang cerah: langit #8EC5F0, batu ngarai #C47B4E/#A55E3B, air #2D7EB8
      // ==========================================================================
      const rngC = makePrng(303);
    
      // Tekstur khusus Set C
      const dirtRoadTexC = makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#B89E7A';
        ctx.fillRect(0, 0, w, h);
        const r = makePrng(311);
        for (let i = 0; i < 3200; i++) {
          const k = 150 + Math.floor(r() * 55);
          ctx.fillStyle = `rgba(${k},${k - 22},${k - 48},0.45)`;
          ctx.fillRect(r() * w, r() * h, 3 + r() * 5, 3 + r() * 5);
        }
        // Alur roda gerobak & batu pinggir
        ctx.fillStyle = 'rgba(116, 94, 68, 0.35)';
        ctx.fillRect(w * 0.32, 0, 26, h);
        ctx.fillRect(w * 0.64, 0, 26, h);
        ctx.fillStyle = '#9C9486';
        for (let y = 0; y < h; y += 32) {
          ctx.fillRect(10, y + 4, 24, 22);
          ctx.fillRect(w - 34, y + 6, 24, 20);
        }
      }, 1, 3);
    
      const canyonStrataTexC = makeCanvasTex(512, 512, (ctx, w, h) => {
        const bands = ['#C98A5B', '#B66B42', '#D4A06C', '#9E5636', '#BA774A', '#8D4D32', '#CFA074', '#A85F3C'];
        let y = 0;
        const r = makePrng(319);
        for (let b = 0; b < 18; b++) {
          const bh = 20 + r() * 24;
          ctx.fillStyle = bands[b % bands.length];
          ctx.fillRect(0, y, w, bh + 4);
          ctx.fillStyle = 'rgba(55, 28, 16, 0.14)';
          ctx.fillRect(0, y, w, 3);
          y += bh;
        }
        for (let i = 0; i < 1800; i++) {
          ctx.fillStyle = r() < 0.5 ? 'rgba(255,232,200,0.12)' : 'rgba(60,30,15,0.15)';
          ctx.fillRect(r() * w, r() * h, 6 + r() * 14, 2 + r() * 4);
        }
      }, 2, 2);
    
      const woodWallTexC = makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#9B6F47';
        ctx.fillRect(0, 0, w, h);
        const r = makePrng(323);
        for (let i = 0; i < 12; i++) {
          const y = (i / 12) * h;
          ctx.fillStyle = `rgb(${132 + Math.floor(r() * 34)},${92 + Math.floor(r() * 24)},${58 + Math.floor(r() * 18)})`;
          ctx.fillRect(0, y + 1, w, h / 12 - 2);
          ctx.fillStyle = 'rgba(55, 34, 18, 0.35)';
          ctx.fillRect(0, y, w, 2);
        }
      }, 2, 2);
    
      const stoneWallTexC = makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8F8A80';
        ctx.fillRect(0, 0, w, h);
        const r = makePrng(329);
        for (let row = 0; row < 8; row++) {
          const off = (row % 2) * 18;
          for (let col = -1; col < 6; col++) {
            const lum = 135 + Math.floor(r() * 45);
            ctx.fillStyle = `rgb(${lum},${lum - 4},${lum - 10})`;
            ctx.fillRect(col * 48 + off + 3, row * 32 + 3, 42, 26);
          }
        }
      }, 2, 2);
    
      const brickWallTexC = makeRomanBrickTex('#B36345', 333);
      const damConcreteTexC = makeConcreteTex('#CFC7B8', 337);
    
      // 1. Backdrop perbukitan siang cerah mengelilingi lembah (4 sisi, tanpa ruang kosong)
      const skyTexC = makeSkyBackdropTex(
        '#7AB7EB',
        '#B8DCF6',
        '#EBDDC6',
        { x: 0.78, y: 0.24, r: 0.44, core: 'rgba(255,253,238,0.95)', halo: 'rgba(255,232,175,0.42)', cloudColor: 'rgba(255,255,255,0.72)' },
        { type: 'hills', farColor: '#8CA8BF', nearColor: '#B58962' },
        341
      );
      const skyMatC = new THREE.MeshBasicMaterial({ map: skyTexC, side: THREE.DoubleSide });
      [
        [0, 32, -52, 160, 74, 0],
        [-58, 32, -4, 140, 74, Math.PI / 2],
        [58, 32, -4, 140, 74, -Math.PI / 2],
        [0, 32, 46, 160, 74, Math.PI],
      ].forEach(([sx, sy, sz, sw, sh, ry]) => {
        const bp = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), skyMatC);
        bp.position.set(sx, sy, sz);
        bp.rotation.y = ry;
        gC.add(bp);
      });
    
      // 2. Geografi lembah menyatu: dataran desa (z 8..30, y=2.4), jurang (z -12..8, y=-2.2), ngarai & danau (z -42..-12)
      const grassMatC = new THREE.MeshStandardMaterial({ color: '#789A54', roughness: 0.92 });
      const canyonMatC = new THREE.MeshStandardMaterial({ map: canyonStrataTexC, roughness: 0.9 });
      const woodMatC = new THREE.MeshStandardMaterial({ color: '#7D5636', roughness: 0.86 });
      const darkWoodMatC = new THREE.MeshStandardMaterial({ color: '#5A3D25', roughness: 0.88 });
      const roofShingleMatC = new THREE.MeshStandardMaterial({ color: '#8C4E35', roughness: 0.86 });
      const roofSlateMatC = new THREE.MeshStandardMaterial({ color: '#5A636C', roughness: 0.85 });
    
      // Dataran desa berbatas (z 8.5..32)
      const villagePlateau = new THREE.Mesh(new THREE.BoxGeometry(68, 5.0, 24), grassMatC);
      villagePlateau.position.set(0, -0.1, 20.5);
      gC.add(villagePlateau);
    
      // Jalan desa di tengah + tanah lapang pasar (z 8.5..30)
      const villageRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(9.6, 22.5),
        new THREE.MeshStandardMaterial({ map: dirtRoadTexC, roughness: 0.92 })
      );
      villageRoad.rotation.x = -Math.PI / 2;
      villageRoad.position.set(0, 2.43, 19.6);
      gC.add(villageRoad);
    
      const marketSquare = new THREE.Mesh(
        new THREE.CircleGeometry(6.4, 24),
        new THREE.MeshStandardMaterial({ map: dirtRoadTexC, color: '#D2BC98', roughness: 0.9 })
      );
      marketSquare.rotation.x = -Math.PI / 2;
      marketSquare.position.set(0, 2.44, 15.8);
      gC.add(marketSquare);
    
      // Tembok batu tepi tebing desa menghadap jurang (z = 8.6)
      const rimWall = new THREE.Mesh(
        new THREE.BoxGeometry(52, 5.2, 1.2),
        new THREE.MeshStandardMaterial({ map: stoneWallTexC, roughness: 0.9 })
      );
      rimWall.position.set(0, 0.2, 8.6);
      gC.add(rimWall);
    
      // Dasar jurang & alur sungai keluar dari Bendungan Hoover
      const chasmFloor = new THREE.Mesh(
        new THREE.BoxGeometry(68, 1.2, 30),
        new THREE.MeshStandardMaterial({ color: '#8A745C', roughness: 0.95 })
      );
      chasmFloor.position.set(0, -2.8, -5.0);
      gC.add(chasmFloor);
    
      const riverOutMatC = new THREE.MeshStandardMaterial({ color: '#3988BF', roughness: 0.24, metalness: 0.12 });
      const riverOut = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 22), riverOutMatC);
      riverOut.rotation.x = -Math.PI / 2;
      riverOut.position.set(0, -2.14, -1.5);
      gC.add(riverOut);
    
      // Dinding ngarai berstrata warna mengapit jurang dan bendungan (kiri & kanan, berlapis kedalaman)
      const canyonBlocksC = [
        // Sisi kiri (-X)
        [-21, 8.5, -12, 16, 24, 24, 0.08],
        [-16, 5.5, -4, 12, 18, 14, -0.12],
        [-24, 11.5, -24, 18, 28, 22, 0.15],
        [-26, 7.2, 14, 16, 15, 22, -0.05],
        // Sisi kanan (+X)
        [21, 8.5, -12, 16, 24, 24, -0.08],
        [16, 5.5, -4, 12, 18, 14, 0.12],
        [24, 11.5, -24, 18, 28, 22, -0.15],
        [26, 7.2, 14, 16, 15, 22, 0.05],
        // Punggung bukit belakang danau (z=-42)
        [-16, 15.5, -40, 28, 24, 14, 0.1],
        [16, 16.5, -40, 28, 26, 14, -0.1],
        [0, 14.2, -43, 24, 22, 12, 0],
      ];
      canyonBlocksC.forEach(([cx, cy, cz, cw, ch, cd, ry]) => {
        const cliff = new THREE.Mesh(new RoundedBoxGeometry(cw, ch, cd, 2, 1.1), canyonMatC);
        cliff.position.set(cx, cy, cz);
        cliff.rotation.y = ry;
        gC.add(cliff);
      });
    
      // Vegetasi semak & pinus di tepi ngarai dan bukit
      const treesC = [];
      [
        [-13.5, 14.5, -6.5, 0.95], [13.5, 14.5, -6.5, 1.0],
        [-16.0, 17.5, -18.5, 1.1], [16.0, 17.5, -19.5, 1.15],
        [-15.2, 2.4, 11.5, 1.0], [15.4, 2.4, 12.2, 0.95],
        [-14.8, 2.4, 22.8, 1.1], [15.0, 2.4, 23.0, 1.05],
        [-6.8, 2.4, 25.5, 0.9], [7.2, 2.4, 25.2, 0.92],
      ].forEach(([tx, ty, tz, sc], i) => {
        const tr = addSimpleTree(gC, tx, ty, tz, sc, i % 2 === 0 ? '#5D8E49' : '#4E7D42', '#6B4C32', i < 4 ? 'cypress' : 'round');
        treesC.push({ crown: tr.crown, ph: i * 0.95 });
      });
    
      // 3. C1 (40.0 – 46.8, L8) — MORF DESA: MODERN MENYUSUT → KAYU/BATA/BATU TUMBUH + DRESSING
      const modernHousesC = [];
      const tradHousesC = [];
      const chimneySmokesC = [];
    
      const modFacadeTexC = makeFacadeTex('#A8B2BA', '#FFF0C2', 4, 4, 349);
      const modHouseMatC = new THREE.MeshStandardMaterial({ map: modFacadeTexC, roughness: 0.65 });
      const modTrimMatC = new THREE.MeshStandardMaterial({ color: '#DDE3E8', roughness: 0.6 });
    
      const tradMatsC = [
        new THREE.MeshStandardMaterial({ map: woodWallTexC, roughness: 0.88 }),
        new THREE.MeshStandardMaterial({ map: brickWallTexC, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ map: stoneWallTexC, roughness: 0.9 }),
      ];
    
      const houseSlotsC = [
        [-9.2, 11.5, Math.PI / 2, 0],
        [-9.4, 16.5, Math.PI / 2, 1],
        [-9.2, 21.8, Math.PI / 2, 2],
        [9.2, 11.5, -Math.PI / 2, 1],
        [9.4, 16.5, -Math.PI / 2, 2],
        [9.2, 21.8, -Math.PI / 2, 0],
        [-14.8, 16.0, Math.PI / 2, 2],
        [14.8, 16.0, -Math.PI / 2, 0],
      ];
    
      houseSlotsC.forEach(([hx, hz, ry, matIdx], i) => {
        // Rumah modern kotak beton-kaca (menyusut hilang saat L8)
        const mh = new THREE.Group();
        mh.position.set(hx, 2.4, hz);
        mh.rotation.y = ry;
        const mb = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.4 + (i % 2) * 1.4, 4.0), modHouseMatC);
        mb.position.y = (5.4 + (i % 2) * 1.4) * 0.5;
        const mRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, 4.4), modTrimMatC);
        mRoof.position.y = 5.4 + (i % 2) * 1.4 + 0.15;
        mh.add(mb, mRoof);
        gC.add(mh);
        modernHousesC.push({ mesh: mh, delay: i * 0.14 });
    
        // Rumah rendah kayu/bata/batu (tumbuh menggantikan)
        const th = new THREE.Group();
        th.position.set(hx, 2.4, hz);
        th.rotation.y = ry;
        const hH = 3.1 + (i % 3) * 0.35;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.55, 4.2), tradMatsC[2]);
        plinth.position.y = 0.27;
        const body = new THREE.Mesh(new THREE.BoxGeometry(4.5, hH, 4.0), tradMatsC[matIdx]);
        body.position.y = 0.55 + hH * 0.5;
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(3.55, 2.0, 4),
          i % 2 === 0 ? roofShingleMatC : roofSlateMatC
        );
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(1.06, 1, 0.96);
        roof.position.y = 0.55 + hH + 0.95;
        // Pintu kayu & 2 jendela
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, 0.12), darkWoodMatC);
        door.position.set(0, 1.35, 2.04);
        const winMat = new THREE.MeshStandardMaterial({ color: '#4E5D6B', roughness: 0.5 });
        [-1.35, 1.35].forEach((wx) => {
          const wn = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.12), winMat);
          wn.position.set(wx, 2.1, 2.04);
          th.add(wn);
        });
        // Cerobong bata
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.6, 0.55), tradMatsC[1]);
        chim.position.set(1.2, hH + 1.65, -0.6);
        th.add(plinth, body, roof, door, chim);
        gC.add(th);
        tradHousesC.push({ mesh: th, delay: i * 0.15 });
    
        // Asap cerobong tipis (ambient 1) untuk 4 rumah
        if (i < 4) {
          for (let p = 0; p < 4; p++) {
            const smMat = new THREE.MeshBasicMaterial({ color: '#EAE6DF', transparent: true, opacity: 0.45, depthWrite: false });
            const sm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), smMat);
            gC.add(sm);
            chimneySmokesC.push({
              mesh: sm,
              mat: smMat,
              x0: hx + (hx < 0 ? 0.6 : -0.6),
              y0: 2.4 + hH + 2.55,
              z0: hz - 0.5,
              ph: i * 0.7 + p * 0.25,
            });
          }
        }
      });
    
      // Dressing pasar desa: 2 kios pasar bertenda, sumur batu, gerobak kayu, pagar, jemuran
      const villageDressingC = new THREE.Group();
      villageDressingC.position.y = 2.4;
      gC.add(villageDressingC);
    
      [[-4.2, 14.5, 0.25, '#C85E3D'], [4.2, 15.6, -0.22, '#3D789E']].forEach(([kx, kz, ry, col]) => {
        const st = new THREE.Group();
        st.position.set(kx, 0, kz);
        st.rotation.y = ry;
        [[-1.1, -0.7], [1.1, -0.7], [-1.1, 0.7], [1.1, 0.7]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), woodMatC);
          p.position.set(px, 1.1, pz);
          st.add(p);
        });
        const awn = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.1, 1.85),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
        );
        awn.position.set(0, 2.25, 0);
        awn.rotation.x = 0.16;
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 0.85), woodMatC);
        tbl.position.set(0, 0.41, 0.25);
        const cr1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), new THREE.MeshStandardMaterial({ color: '#D5A24C', roughness: 0.9 }));
        cr1.position.set(-0.55, 1.0, 0.25);
        const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.45), new THREE.MeshStandardMaterial({ color: '#84A44C', roughness: 0.9 }));
        cr2.position.set(0.45, 0.98, 0.25);
        st.add(awn, tbl, cr1, cr2);
        villageDressingC.add(st);
      });
    
      // Sumur desa di tepi pasar
      const wellC = new THREE.Group();
      wellC.position.set(-2.5, 0, 18.6);
      const wellRing = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.95, 12), tradMatsC[2]);
      wellRing.position.y = 0.48;
      const wPostL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), woodMatC);
      wPostL.position.set(-0.75, 1.45, 0);
      const wPostR = wPostL.clone();
      wPostR.position.x = 0.75;
      const wRoof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.85, 4), roofShingleMatC);
      wRoof.rotation.y = Math.PI / 4;
      wRoof.position.y = 2.48;
      wellC.add(wellRing, wPostL, wPostR, wRoof);
      villageDressingC.add(wellC);
    
      // Gerobak kayu di sisi jalan
      const cartC = new THREE.Group();
      cartC.position.set(2.8, 0, 19.8);
      cartC.rotation.y = -0.35;
      const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 2.0), woodMatC);
      cartBed.position.y = 0.75;
      [-0.78, 0.78].forEach((wx) => {
        const wh = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 6, 14), darkWoodMatC);
        wh.rotation.y = Math.PI / 2;
        wh.position.set(wx, 0.48, 0);
        cartC.add(wh);
      });
      cartC.add(cartBed);
      villageDressingC.add(cartC);
    
      // Pagar kayu tepi jalan & jemuran pakaian
      [-5.6, 5.6].forEach((fx) => {
        for (let fz = 10.5; fz <= 23.5; fz += 3.2) {
          const fp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), woodMatC);
          fp.position.set(fx, 0.45, fz);
          villageDressingC.add(fp);
        }
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 13.4), woodMatC);
        rail.position.set(fx, 0.72, 17.0);
        villageDressingC.add(rail);
      });
    
      const laundryC = [];
      const clothColsC = ['#E4E8EC', '#D66D52', '#5A8AB5', '#E2BD5A'];
      const lineC = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 5.2, 6), darkWoodMatC);
      lineC.rotation.z = Math.PI / 2;
      lineC.position.set(-6.8, 2.35, 19.2);
      villageDressingC.add(lineC);
      for (let c = 0; c < 4; c++) {
        const cl = new THREE.Mesh(
          new THREE.PlaneGeometry(0.62, 0.82),
          new THREE.MeshStandardMaterial({ color: clothColsC[c], side: THREE.DoubleSide, roughness: 0.9 })
        );
        cl.position.set(-8.3 + c * 0.95, 1.92, 19.2);
        villageDressingC.add(cl);
        laundryC.push({ mesh: cl, ph: c * 1.1 });
      }
    
      // Burung melintas & awan siang (ambient 2 & 3 Set C)
      const birdsC = [];
      const birdMatC = new THREE.MeshBasicMaterial({ color: '#3B4856' });
      for (let i = 0; i < 6; i++) {
        const bg = new THREE.Group();
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.05, 0.18), birdMatC);
        wL.position.x = -0.3;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.05, 0.18), birdMatC);
        wR.position.x = 0.3;
        bg.add(wL, wR);
        gC.add(bg);
        birdsC.push({ root: bg, wL, wR, x0: -26 + i * 7.5, y0: 19.5 + (i % 3) * 2.1, z0: 4 - i * 4.2, ph: i * 1.25 });
      }
      const cloudsC = [];
      const cloudMatC = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.72 });
      for (let i = 0; i < 5; i++) {
        const cg = new THREE.Group();
        const x0 = -36 + i * 18;
        cg.position.set(x0, 32 + (i % 2) * 3.5, -36 - (i % 3) * 4);
        for (let p = 0; p < 3; p++) {
          const pf = new THREE.Mesh(new THREE.SphereGeometry(2.8 + p * 0.4, 10, 8), cloudMatC);
          pf.scale.set(2.1, 0.52, 0.7);
          pf.position.set((p - 1) * 3.0, (p % 2) * 0.4, 0);
          cg.add(pf);
        }
        gC.add(cg);
        cloudsC.push({ mesh: cg, x0, speed: 0.42 + (i % 3) * 0.14 });
      }
    
      // 4. C2 (46.8 – 52.8, L9) — MENARA HANTU WIREFRAME + JEMBATAN + DEREK RUNTUH (bakeEulerTrack)
      const collapseGrpC = new THREE.Group();
      gC.add(collapseGrpC);
    
      const ghostWireMatC = new THREE.MeshBasicMaterial({
        color: '#D4F1FF',
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      });
      const ghostCoreMatC = new THREE.MeshStandardMaterial({
        color: '#8CB4CC',
        transparent: true,
        opacity: 0.28,
        roughness: 0.4,
      });
      const craneMatC = new THREE.MeshStandardMaterial({ color: '#E2A42B', roughness: 0.65, metalness: 0.25 });
      const bridgeMatC = new THREE.MeshStandardMaterial({ color: '#9BA5AE', roughness: 0.78 });
    
      const collapseSpecsC = [];
      const collapseMeshesC = [];
    
      // Helper menambah modul runtuhan deterministik
      const addCollapsePart = (geo, mat, px, py, pz, vx, vy, vz, delay, groundY = -1.9) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(px, py, pz);
        collapseGrpC.add(m);
        collapseMeshesC.push(m);
        collapseSpecsC.push({
          px, py, pz,
          vx, vy, vz,
          rx: 0, ry: 0, rz: 0,
          wx: randRange(rngC, -2.6, 2.6),
          wy: randRange(rngC, -2.2, 2.2),
          wz: randRange(rngC, -2.6, 2.6),
          delay,
          groundY,
          restitution: 0.22,
          drag: 0.14,
        });
      };
    
      // 3 menara hantu wireframe pencakar langit di jurang (z -2..5)
      const ghostTowersDef = [
        { x: -5.4, z: 1.8, tiers: 6, w: 3.1, d: 3.1, tDelay: 0.0 },
        { x: 0.2, z: 3.4, tiers: 7, w: 3.4, d: 3.2, tDelay: 0.45 },
        { x: 5.5, z: 0.6, tiers: 6, w: 3.0, d: 3.0, tDelay: 0.85 },
      ];
      ghostTowersDef.forEach((tw) => {
        for (let k = 0; k < tw.tiers; k++) {
          const py = -0.8 + k * 2.35;
          const gBox = new THREE.BoxGeometry(tw.w, 2.2, tw.d);
          const partDelay = tw.tDelay + k * 0.16;
          addCollapsePart(
            gBox,
            ghostWireMatC,
            tw.x, py, tw.z,
            randRange(rngC, -1.6, 1.6),
            0.5 + randRange(rngC, 0, 1.1),
            randRange(rngC, -1.4, 1.4),
            partDelay,
            -1.5
          );
          if (k % 2 === 0) {
            addCollapsePart(
              new THREE.BoxGeometry(tw.w * 0.78, 1.9, tw.d * 0.78),
              ghostCoreMatC,
              tw.x, py, tw.z,
              randRange(rngC, -1.3, 1.3),
              0.3,
              randRange(rngC, -1.2, 1.2),
              partDelay + 0.04,
              -1.6
            );
          }
        }
      });
    
      // Jembatan beton melintasi jurang (z = 6.0, y = 3.2) runtuh terbelah
      for (let b = -3; b <= 3; b++) {
        addCollapsePart(
          new THREE.BoxGeometry(3.2, 0.75, 2.4),
          bridgeMatC,
          b * 3.3, 3.2, 6.0,
          b * 0.35, -0.4, randRange(rngC, -0.6, 0.6),
          1.25 + Math.abs(b) * 0.18,
          -1.85
        );
      }
      // Pilar jembatan
      [-4.5, 4.5].forEach((px, idx) => {
        addCollapsePart(
          new THREE.BoxGeometry(1.1, 4.8, 1.4),
          bridgeMatC,
          px, 0.4, 6.0,
          idx === 0 ? -1.1 : 1.1, 0.1, -0.5,
          1.35,
          -1.7
        );
      });
    
      // Derek konstruksi (tower crane) di sisi kanan jurang (x=8.4, z=2.8)
      for (let c = 0; c < 6; c++) {
        addCollapsePart(
          new THREE.BoxGeometry(1.1, 2.4, 1.1),
          craneMatC,
          8.4, -0.8 + c * 2.45, 2.8,
          -1.2 - c * 0.25, 0.3, -0.4,
          1.65 + c * 0.12,
          -1.75
        );
      }
      // Lengan jib derek horizontal
      for (let j = 0; j < 4; j++) {
        addCollapsePart(
          new THREE.BoxGeometry(2.6, 0.85, 0.85),
          craneMatC,
          6.8 - j * 2.6, 13.8, 2.8,
          -2.2, 0.6, -0.7,
          1.55 + j * 0.08,
          -1.8
        );
      }
    
      // Pre-bake seluruh lintasan runtuh dengan semi-implicit Euler dt=1/240, gravitasi -9.81
      const bakedCollapseC = bakeEulerTrack(collapseSpecsC, 4.8, null, 1 / 240, 60);
    
      // Debu runtuhan di dasar jurang
      const chasmDustC = [];
      const cDustGeo = new THREE.DodecahedronGeometry(1.3, 1);
      for (let i = 0; i < 16; i++) {
        const dm = new THREE.MeshStandardMaterial({ color: '#D4C8B4', roughness: 1, transparent: true, opacity: 0, depthWrite: false });
        const df = new THREE.Mesh(cDustGeo, dm);
        gC.add(df);
        chasmDustC.push({
          mesh: df,
          mat: dm,
          x0: -9 + (i / 15) * 18,
          z0: -1 + (i % 4) * 2.4,
          delay: 0.7 + (i % 5) * 0.32,
        });
      }
    
      // 5. C3 (52.8 – 64.7, L10) — BENDUNGAN HOOVER MELENGKUNG + X-RAY DIAGONAL + 13 LAPIS PIPA
      const damGrpC = new THREE.Group();
      gC.add(damGrpC);
    
      const DAM_ARC_CZ = 13.0; // Pusat kurva di hilir (+Z) sehingga muka hilir cekung di z ≈ -12
      const DAM_R_BASE = 25.0;
      const DAM_Y0 = -2.2;
      const DAM_Y1 = 17.4;
      const DAM_COLS = 18;
      const DAM_TIERS = 13;
      const DAM_ANG_MAX = 0.56;
    
      // Bangun blok-blok badan bendungan agar belahan diagonal padat vs X-ray mulus
      const damSolidMat = new THREE.MeshStandardMaterial({ map: damConcreteTexC, roughness: 0.82 });
      const damXrayMat = new THREE.MeshStandardMaterial({
        color: '#88C4DC',
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 1.0,
        depthWrite: true,
      });
    
      const damXrayBlocks = [];
      const tierH = (DAM_Y1 - DAM_Y0) / DAM_TIERS;
    
      for (let iy = 0; iy < DAM_TIERS; iy++) {
        const v = iy / (DAM_TIERS - 1); // 0 bawah -> 1 puncak
        const yMid = DAM_Y0 + (iy + 0.5) * tierH;
        const thick = lerp(6.8, 2.5, v);
        const rFront = DAM_R_BASE - lerp(1.9, 0.0, v); // lereng halus makin ke bawah makin maju
        const rMid = rFront + thick * 0.5;
    
        for (let ix = 0; ix < DAM_COLS; ix++) {
          const u = ix / (DAM_COLS - 1); // 0 kiri (-X) -> 1 kanan (+X)
          const ang = lerp(-DAM_ANG_MAX, DAM_ANG_MAX, u);
          const segW = (rMid * (DAM_ANG_MAX * 2)) / DAM_COLS + 0.16;
    
          // Belahan diagonal: separuh kanan-bawah ke kanan-atas jadi transparan X-ray
          const diagScore = u - v * 0.36;
          const isXraySide = diagScore > 0.32;
    
          const blk = new THREE.Mesh(
            new THREE.BoxGeometry(segW, tierH + 0.06, thick),
            isXraySide ? damXrayMat : damSolidMat
          );
          blk.position.set(
            Math.sin(ang) * rMid,
            yMid,
            DAM_ARC_CZ - Math.cos(ang) * rMid
          );
          blk.rotation.y = -ang;
          damGrpC.add(blk);
          if (isXraySide) damXrayBlocks.push(blk);
        }
      }
    
      // Puncak bendungan: parapet jalan raya + tiang lampu puncak + 4 menara intake di sisi danau
      const crestParapetMat = new THREE.MeshStandardMaterial({ color: '#DDD5C7', roughness: 0.78 });
      for (let ix = 0; ix < 16; ix++) {
        const ang = lerp(-DAM_ANG_MAX, DAM_ANG_MAX, (ix + 0.5) / 16);
        const rCrest = DAM_R_BASE + 1.25;
        const para = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 0.4), crestParapetMat);
        para.position.set(Math.sin(ang) * (rCrest - 1.15), DAM_Y1 + 0.42, DAM_ARC_CZ - Math.cos(ang) * (rCrest - 1.15));
        para.rotation.y = -ang;
        damGrpC.add(para);
      }
    
      // 4 Menara Intake silinder putih di danau belakang bendungan
      [-0.38, -0.16, 0.16, 0.38].forEach((ang) => {
        const rInt = DAM_R_BASE + 5.6;
        const tx = Math.sin(ang) * rInt;
        const tz = DAM_ARC_CZ - Math.cos(ang) * rInt;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 11.5, 14), crestParapetMat);
        tower.position.set(tx, 15.8, tz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.1, 0.85, 14), new THREE.MeshStandardMaterial({ color: '#B7AEA0', roughness: 0.7 }));
        cap.position.set(tx, 21.8, tz);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 4.4), crestParapetMat);
        bridge.position.set(Math.sin(ang) * (rInt - 2.2), 17.5, DAM_ARC_CZ - Math.cos(ang) * (rInt - 2.2));
        bridge.rotation.y = -ang;
        damGrpC.add(tower, cap, bridge);
      });
    
      // 13 LAPIS PIPA PENDINGIN BIRU ZIG-ZAG + PULSA ALIRAN + INTI PANAS ORANYE MEREDAM
      const pipesGrpC = new THREE.Group();
      damGrpC.add(pipesGrpC);
    
      const pipeMatC = new THREE.MeshStandardMaterial({
        color: '#22B8FF',
        emissive: '#0B6DA8',
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.3,
      });
      const pulseMatC = new THREE.MeshBasicMaterial({ color: '#B5F4FF' });
      const heatCoreMatC = new THREE.MeshBasicMaterial({
        color: '#FF6A1A',
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
    
      const pipePulsesC = [];
      const pipeCurvesC = [];
      const heatCoresC = [];
    
      for (let ly = 0; ly < 13; ly++) {
        const v = ly / 12;
        const yL = DAM_Y0 + 1.1 + v * (DAM_Y1 - DAM_Y0 - 2.2);
        const rCenter = DAM_R_BASE - lerp(1.9, 0.0, v) + lerp(3.4, 1.25, v);
        const zigAmp = lerp(1.45, 0.55, v);
        const uMin = Math.max(0.18, 0.28 + v * 0.32);
        const uMax = 0.96;
    
        const pts = [];
        const zigSteps = 14;
        for (let s = 0; s <= zigSteps; s++) {
          const f = s / zigSteps;
          const u = lerp(uMin, uMax, f);
          const ang = lerp(-DAM_ANG_MAX, DAM_ANG_MAX, u);
          const rOff = (s % 2 === 0 ? -1 : 1) * zigAmp;
          const r = rCenter + rOff;
          pts.push(new THREE.Vector3(Math.sin(ang) * r, yL, DAM_ARC_CZ - Math.cos(ang) * r));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        pipeCurvesC.push(curve);
    
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.16, 6, false), pipeMatC);
        pipesGrpC.add(tube);
    
        // 3 pulsa aliran cahaya biru-putih bergerak di setiap lapis pipa
        for (let p = 0; p < 3; p++) {
          const pm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), pulseMatC);
          pipesGrpC.add(pm);
          pipePulsesC.push({ mesh: pm, curveIdx: ly, ph: (p / 3) + ly * 0.11 });
        }
    
        // Inti panas oranye di antara pipa (meredam saat aliran pendingin bekerja)
        if (ly >= 1 && ly <= 11) {
          const angMid = lerp(-DAM_ANG_MAX, DAM_ANG_MAX, lerp(uMin + 0.08, uMax - 0.08, 0.5));
          const hBox = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 2.2), heatCoreMatC);
          hBox.position.set(Math.sin(angMid) * rCenter, yL, DAM_ARC_CZ - Math.cos(angMid) * rCenter);
          hBox.rotation.y = -angMid;
          pipesGrpC.add(hBox);
          heatCoresC.push(hBox);
        }
      }
    
      // Danau biru di belakang bendungan (Lake Mead) + tepian berbatu + 2 tenda kemah kecil
      const lakeWaterC = new THREE.Mesh(
        new THREE.PlaneGeometry(44, 34),
        new THREE.MeshStandardMaterial({ color: '#277AB5', roughness: 0.18, metalness: 0.18 })
      );
      lakeWaterC.rotation.x = -Math.PI / 2;
      lakeWaterC.position.set(0, 15.6, -28.5);
      damGrpC.add(lakeWaterC);
    
      // Tepian berbatu & 2 tenda kemah kecil di pinggir danau
      const campLedge = new THREE.Mesh(new RoundedBoxGeometry(10.5, 2.2, 8.5, 2, 0.4), canyonMatC);
      campLedge.position.set(-14.2, 15.2, -25.0);
      damGrpC.add(campLedge);
    
      const tentColorsC = ['#E2723B', '#E8C547'];
      [[-13.5, 16.3, -24.2, 0.35], [-15.2, 16.3, -26.0, -0.25]].forEach(([tx, ty, tz, ry], idx) => {
        const tMesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.95, 1.25, 3),
          new THREE.MeshStandardMaterial({ color: tentColorsC[idx], roughness: 0.85 })
        );
        tMesh.position.set(tx, ty + 0.62, tz);
        tMesh.rotation.y = ry;
        damGrpC.add(tMesh);
      });
    
      // Buih air putih bergejolak di kaki bendungan (z ≈ -10.2, y = -2.0)
      const foamPuffsC = [];
      const foamMatC = new THREE.MeshBasicMaterial({ color: '#EFF9FF', transparent: true, opacity: 0.82 });
      for (let i = 0; i < 18; i++) {
        const fm = new THREE.Mesh(new THREE.SphereGeometry(0.65 + (i % 3) * 0.28, 8, 8), foamMatC);
        fm.scale.set(1.4, 0.45, 1.1);
        const xPos = -6.2 + (i / 17) * 12.4;
        const zPos = -10.8 + (i % 3) * 1.05;
        fm.position.set(xPos, -1.95, zPos);
        damGrpC.add(fm);
        foamPuffsC.push({ mesh: fm, x0: xPos, z0: zPos, ph: i * 0.72 });
      }
    
      // Kartu Info Set C (aksen cyan)
      const cardC = createInfoCard(
        'BENDUNGAN HOOVER',
        ['3,25 juta yard kubik beton', '582 mil pipa vs 125 tahun dingin'],
        '#38D0F2'
      );
      gC.add(cardC);
    
      const _tmpPulsePt = new THREE.Vector3();
    
      function applySetC(t) {
        const active = t >= WINDOWS.C[0] - 0.15 && t <= WINDOWS.C[1] + 0.15;
        gC.visible = active;
        if (!active) return;
    
        const tc = t - WINDOWS.C[0];
        applyEnvRig(SET_X.C, '#8AC3F0', '#C4A582', 1.22, '#FFF3D8', 2.05, [28, 38, 22], '#8AC3F0');
    
        // Ambient bergerak: awan, burung, pepohonan, asap cerobong, jemuran, buih air
        for (let i = 0; i < cloudsC.length; i++) {
          cloudsC[i].mesh.position.x = cloudsC[i].x0 + tc * cloudsC[i].speed;
        }
        for (let i = 0; i < treesC.length; i++) {
          treesC[i].crown.rotation.z = Math.sin(t * 1.9 + treesC[i].ph) * 0.036;
        }
        for (let i = 0; i < birdsC.length; i++) {
          const b = birdsC[i];
          const ang = tc * 0.24 + b.ph;
          b.root.position.set(b.x0 + Math.sin(ang) * 9.5 + tc * 0.55, b.y0 + Math.cos(ang * 1.4) * 0.6, b.z0 + Math.cos(ang) * 4.2);
          const fl = Math.sin(t * 7.8 + b.ph) * 0.46;
          b.wL.rotation.z = fl;
          b.wR.rotation.z = -fl;
        }
        for (let i = 0; i < laundryC.length; i++) {
          laundryC[i].mesh.rotation.x = Math.sin(t * 3.1 + laundryC[i].ph) * 0.22;
        }
        for (let i = 0; i < foamPuffsC.length; i++) {
          const fp = foamPuffsC[i];
          fp.mesh.position.z = fp.z0 + ((t * 1.4 + fp.ph) % 1) * 1.3;
          fp.mesh.scale.y = 0.38 + Math.sin(t * 6.5 + fp.ph) * 0.16;
        }
    
        // C1 (40.0–46.8): Morf desa modern menyusut -> kayu/bata/batu tumbuh
        const smokeVis = smoothRange(t, 42.8, 44.5);
        for (let i = 0; i < modernHousesC.length; i++) {
          const mh = modernHousesC[i];
          const shrink = 1 - smoothRange(t, 40.5 + mh.delay, 42.4 + mh.delay);
          mh.mesh.visible = shrink > 0.01;
          mh.mesh.scale.set(Math.max(0.01, shrink), Math.max(0.01, shrink), Math.max(0.01, shrink));
        }
        for (let i = 0; i < tradHousesC.length; i++) {
          const th = tradHousesC[i];
          const grow = smoothRange(t, 41.3 + th.delay, 43.4 + th.delay);
          th.mesh.visible = grow > 0.01;
          th.mesh.scale.set(0.6 + 0.4 * grow, Math.max(0.01, grow), 0.6 + 0.4 * grow);
        }
        const dressGrow = smoothRange(t, 41.8, 43.8);
        villageDressingC.visible = dressGrow > 0.01;
        villageDressingC.scale.y = Math.max(0.01, dressGrow);
    
        for (let i = 0; i < chimneySmokesC.length; i++) {
          const sm = chimneySmokesC[i];
          sm.mesh.visible = smokeVis > 0.02;
          if (sm.mesh.visible) {
            const u = (t * 0.36 + sm.ph) % 1;
            sm.mesh.position.set(sm.x0 + u * 1.4 + Math.sin(t * 2 + sm.ph) * 0.18, sm.y0 + u * 3.6, sm.z0 - u * 0.8);
            sm.mesh.scale.setScalar(0.55 + u * 1.5);
            sm.mat.opacity = Math.sin(u * Math.PI) * 0.42 * smokeVis;
          }
        }
    
        // C2 (46.8–52.8): Menara hantu wireframe + jembatan + derek muncul lalu runtuh
        const ghostFadeIn = smoothRange(t, 46.2, 47.4);
        const collapseElapsed = Math.max(0, t - 47.85);
        const rubbleFade = 1 - smoothRange(t, 55.2, 57.5); // tetap di dasar jurang lalu bersih halus di C3
        collapseGrpC.visible = ghostFadeIn > 0.01 && rubbleFade > 0.01;
        if (collapseGrpC.visible) {
          ghostWireMatC.opacity = 0.85 * ghostFadeIn * rubbleFade;
          ghostCoreMatC.opacity = 0.28 * ghostFadeIn * rubbleFade;
          for (let i = 0; i < collapseMeshesC.length; i++) {
            const sp = collapseSpecsC[i];
            const m = collapseMeshesC[i];
            const fe = collapseElapsed - sp.delay;
            if (fe <= 0) {
              m.position.set(sp.px, sp.py, sp.pz);
              m.rotation.set(0, 0, 0);
            } else {
              sampleEulerTrack(bakedCollapseC, i, fe, m);
            }
          }
        }
        for (let i = 0; i < chasmDustC.length; i++) {
          const cd = chasmDustC[i];
          const u = clamp01((collapseElapsed - cd.delay) / 2.8);
          cd.mesh.visible = u > 0.01 && u < 0.99;
          if (cd.mesh.visible) {
            cd.mesh.position.set(cd.x0, -1.6 + smooth(u) * 3.8, cd.z0);
            cd.mesh.scale.setScalar(0.8 + smooth(u) * 2.4);
            cd.mat.opacity = Math.sin(u * Math.PI) * 0.52;
          }
        }
    
        // C3 (52.8–64.7): Belah X-ray diagonal Bendungan Hoover + 13 lapis pipa + inti panas meredam
        const xrayProg = smoothRange(t, 54.6, 57.8);
        damXrayMat.opacity = lerp(1.0, 0.17, xrayProg);
        damXrayMat.depthWrite = xrayProg < 0.25;
        pipesGrpC.visible = xrayProg > 0.05;
    
        if (pipesGrpC.visible) {
          pipeMatC.emissiveIntensity = 0.35 + xrayProg * 0.85;
          // Inti panas oranye memuncak saat X-ray terbuka, lalu meredam saat air dingin mengalir
          const heatRise = smoothRange(t, 55.2, 57.8);
          const heatCool = 1 - smoothRange(t, 58.6, 63.2);
          heatCoreMatC.opacity = heatRise * lerp(0.14, 0.68, heatCool);
          heatCoreMatC.color.setRGB(
            lerp(0.35, 1.0, heatCool),
            lerp(0.55, 0.42, heatCool),
            lerp(0.85, 0.10, heatCool)
          );
    
          for (let i = 0; i < pipePulsesC.length; i++) {
            const pp = pipePulsesC[i];
            const u = (t * 0.32 + pp.ph) % 1;
            pipeCurvesC[pp.curveIdx].getPointAt(u, _tmpPulsePt);
            pp.mesh.position.copy(_tmpPulsePt);
            pp.mesh.scale.setScalar(0.8 + xrayProg * 0.45);
          }
        }
    
        updateCardBillboard(cardC, t, SET_X.C, cardWindowAlpha(t, 40.8, 63.4, 0.45));
      }
    
      // ==========================================================================
      // SET D (64.7 – 71.5) — SATU HARI DI GANG KOTA RENDAH (PAGI → SENJA → MALAM)
      // Kontrak CAM: gang sumbu Z (-22..18), keluar halus lewat gap kanan di z=-9..-2
      // ==========================================================================
      const rngD = makePrng(404);
    
      const cobbleTexD = makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#7E7262';
        ctx.fillRect(0, 0, w, h);
        const r = makePrng(411);
        const rows = 14;
        const cols = 10;
        const rw = w / cols;
        const rh = h / rows;
        for (let row = 0; row < rows; row++) {
          const off = (row % 2) * (rw * 0.5);
          for (let col = -1; col <= cols; col++) {
            const v = 108 + Math.floor(r() * 48);
            ctx.fillStyle = `rgb(${v},${v - 8},${v - 18})`;
            ctx.fillRect(col * rw + off + 3, row * rh + 3, rw - 6, rh - 6);
          }
        }
      }, 2, 6);
    
      // 1. Lantai gang tanah/batu berbatas + trotoar rendah
      const alleyGroundD = new THREE.Mesh(
        new THREE.BoxGeometry(36, 0.6, 52),
        new THREE.MeshStandardMaterial({ map: cobbleTexD, roughness: 0.92 })
      );
      alleyGroundD.position.set(0, -0.3, -2);
      gD.add(alleyGroundD);
    
      // 2. Langit dinamis siang → senja → malam (4 dinding horizon + bintang malam)
      const skyPlaneMatD = new THREE.MeshBasicMaterial({ color: '#9AC7EA', side: THREE.DoubleSide });
      const horizonSilhouetteTexD = makeCanvasTex(1024, 384, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const r = makePrng(419);
        // Siluet atap rumah rendah & perbukitan menutup kaki langit
        ctx.fillStyle = 'rgba(42, 46, 58, 0.85)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 24) {
          const y = h * 0.62 - Math.sin((x / w) * Math.PI * 4) * 26 - r() * 18;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        // Bintang samar di atas (muncul saat malam)
        ctx.fillStyle = 'rgba(255, 250, 232, 0.9)';
        for (let s = 0; s < 65; s++) {
          ctx.beginPath();
          ctx.arc(r() * w, r() * h * 0.45, 1.0 + r() * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      const horizonSilMatD = new THREE.MeshBasicMaterial({
        map: horizonSilhouetteTexD,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
    
      [
        [0, 20, -34, 96, 46, 0],
        [-34, 20, -2, 84, 46, Math.PI / 2],
        [34, 20, -2, 84, 46, -Math.PI / 2],
        [0, 20, 30, 96, 46, Math.PI],
      ].forEach(([sx, sy, sz, sw, sh, ry]) => {
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), skyPlaneMatD);
        sp.position.set(sx, sy, sz);
        sp.rotation.y = ry;
        gD.add(sp);
        const sil = new THREE.Mesh(new THREE.PlaneGeometry(sw * 0.96, sh * 0.65), horizonSilMatD);
        sil.position.set(sx * 0.94, 14.5, sz * 0.94);
        sil.rotation.y = ry;
        gD.add(sil);
      });
    
      // 3. Dua baris rumah kayu/bata/batu rendah membingkai gang (kiri & kanan + penutup ujung z=-23)
      const wallMatsD = [
        new THREE.MeshStandardMaterial({ map: woodWallTexC, roughness: 0.88 }),
        new THREE.MeshStandardMaterial({ map: brickWallTexC, roughness: 0.86 }),
        new THREE.MeshStandardMaterial({ map: stoneWallTexC, roughness: 0.9 }),
      ];
      const timberMatD = new THREE.MeshStandardMaterial({ color: '#5A3C24', roughness: 0.9 });
      const roofMatD1 = new THREE.MeshStandardMaterial({ color: '#7D422C', roughness: 0.88 });
      const roofMatD2 = new THREE.MeshStandardMaterial({ color: '#545B63', roughness: 0.86 });
    
      const windowMatsD = [];
      const chimneySmokesD = [];
    
      const buildAlleyHouseD = (x, z, w, h, d, rotY, matIdx, idx) => {
        const hg = new THREE.Group();
        hg.position.set(x, 0, z);
        hg.rotation.y = rotY;
    
        // Pondasi batu + badan rumah kayu/bata/batu
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.75, d + 0.16), wallMatsD[2]);
        base.position.y = 0.37;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMatsD[matIdx]);
        body.position.y = 0.75 + h * 0.5;
        hg.add(base, body);
    
        // Balok kayu rangka eksterior (timber framing)
        [-w * 0.48, 0, w * 0.48].forEach((bx) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.14), timberMatD);
          post.position.set(bx, 0.75 + h * 0.5, d * 0.5 + 0.03);
          hg.add(post);
        });
        const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.2, 0.16), timberMatD);
        crossBeam.position.set(0, 0.75 + h * 0.56, d * 0.5 + 0.04);
        hg.add(crossBeam);
    
        // Atap pelana/piramida miring
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 2.1, 4), idx % 2 === 0 ? roofMatD1 : roofMatD2);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
        roof.position.y = 0.75 + h + 1.0;
        hg.add(roof);
    
        // Pintu kayu
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.12), timberMatD);
        door.position.set(-w * 0.22, 1.0, d * 0.5 + 0.04);
        hg.add(door);
    
        // 3 Jendela yang menyala hangat satu per satu saat malam
        const wMat = new THREE.MeshStandardMaterial({
          color: '#4E5C6B',
          emissive: '#FFAE42',
          emissiveIntensity: 0.0,
          roughness: 0.35,
        });
        windowMatsD.push({ mat: wMat, delay: (idx % 7) * 0.22, ph: idx * 1.3 });
    
        [[w * 0.24, 1.85], [-w * 0.22, 0.75 + h * 0.74], [w * 0.24, 0.75 + h * 0.74]].forEach(([wx, wy]) => {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.08, 0.14), timberMatD);
          frame.position.set(wx, wy, d * 0.5 + 0.03);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.86, 0.18), wMat);
          pane.position.set(wx, wy, d * 0.5 + 0.04);
          hg.add(frame, pane);
        });
    
        // Tenda kain depan rumah (Item dressing)
        if (idx % 2 === 0) {
          const awn = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 0.1, 1.35),
            new THREE.MeshStandardMaterial({ color: idx % 4 === 0 ? '#A84E3A' : '#587556', roughness: 0.9 })
          );
          awn.position.set(w * 0.15, 2.55, d * 0.5 + 0.65);
          awn.rotation.x = 0.24;
          hg.add(awn);
        }
    
        // Cerobong & asap tipis
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.55), wallMatsD[1]);
        chim.position.set(w * 0.28, 0.75 + h + 1.5, -d * 0.15);
        hg.add(chim);
    
        if (idx % 3 === 0) {
          for (let s = 0; s < 3; s++) {
            const smMat = new THREE.MeshBasicMaterial({ color: '#D6D0C8', transparent: true, opacity: 0.34, depthWrite: false });
            const sm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), smMat);
            gD.add(sm);
            chimneySmokesD.push({
              mesh: sm,
              mat: smMat,
              x0: x + (x < 0 ? 1.0 : -1.0),
              y0: 0.75 + h + 2.3,
              z0: z,
              ph: idx * 0.4 + s * 0.33,
            });
          }
        }
    
        gD.add(hg);
      };
    
      // Baris kiri (-X) penuh sepanjang gang
      [14, 7.5, 1.0, -5.5, -12.0, -18.5].forEach((hz, i) => {
        buildAlleyHouseD(-8.2, hz, 5.8, 3.8 + (i % 3) * 0.6, 5.2, Math.PI / 2, i % 3, i);
      });
      // Baris kanan (+X) dengan celah lorong samping di z=-5.5 untuk jalur kamera keluar (70.9–71.5)
      [14, 7.5, 1.2, -11.5, -18.0].forEach((hz, i) => {
        buildAlleyHouseD(8.2, hz, 5.8, 3.6 + ((i + 1) % 3) * 0.6, 5.2, -Math.PI / 2, (i + 1) % 3, i + 6);
      });
      // Penutup ujung gang (-Z, z = -24.2)
      buildAlleyHouseD(-2.8, -24.2, 6.2, 4.6, 5.0, 0, 1, 11);
      buildAlleyHouseD(3.2, -24.2, 6.2, 4.2, 5.0, 0, 0, 12);
    
      // Gapura kayu gerbang samping (z = -5.2, x = 6.2) dilewati kamera saat keluar menuju Set E
      const sideArchD = new THREE.Group();
      sideArchD.position.set(6.5, 0, -5.2);
      [-3.2, 3.2].forEach((az) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.38, 7.6, 0.38), timberMatD);
        p.position.set(0, 3.8, az);
        sideArchD.add(p);
      });
      const archBeam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 7.2), timberMatD);
      archBeam.position.set(0, 7.5, 0);
      sideArchD.add(archBeam);
      gD.add(sideArchD);
    
      // 4. DRESSING GANG >= 12 ITEM
      // Item 1: Pagar kayu di kedua sisi gang
      [-5.1, 5.1].forEach((fx) => {
        [11, 4.5, -14.5].forEach((fz) => {
          const fPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 2.8), timberMatD);
          fPanel.position.set(fx, 0.48, fz);
          gD.add(fPanel);
        });
      });
    
      // Item 2: Sumur batu + timba di sisi kiri gang (x=-3.2, z=3.8)
      const wellD = new THREE.Group();
      wellD.position.set(-3.2, 0, 3.8);
      const wCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.9, 0.92, 12), wallMatsD[2]);
      wCyl.position.y = 0.46;
      const wP1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.12), timberMatD);
      wP1.position.set(-0.72, 1.4, 0);
      const wP2 = wP1.clone();
      wP2.position.x = 0.72;
      const wBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.55, 8), timberMatD);
      wBar.rotation.z = Math.PI / 2;
      wBar.position.y = 1.95;
      const bucketD = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.34, 8), woodMatC);
      bucketD.position.set(0, 1.32, 0);
      const wTop = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.85, 4), roofMatD1);
      wTop.rotation.y = Math.PI / 4;
      wTop.position.y = 2.48;
      wellD.add(wCyl, wP1, wP2, wBar, bucketD, wTop);
      gD.add(wellD);
    
      // Item 3: Gerobak kayu di kanan gang (x=3.5, z=6.2)
      const cartD = new THREE.Group();
      cartD.position.set(3.5, 0, 6.2);
      cartD.rotation.y = 0.25;
      const cBoxD = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 2.0), woodMatC);
      cBoxD.position.y = 0.72;
      [-0.74, 0.74].forEach((wx) => {
        const wh = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 14), timberMatD);
        wh.rotation.y = Math.PI / 2;
        wh.position.set(wx, 0.45, 0);
        cartD.add(wh);
      });
      cartD.add(cBoxD);
      gD.add(cartD);
    
      // Item 4: Jemuran pakaian berwarna melintang di atas gang (2 jalur)
      const laundryD = [];
      const lColorsD = ['#E06448', '#EFE8D8', '#5280A8', '#DFB54E', '#6E9A5A'];
      [-8.5, 0.5].forEach((lz, rowIdx) => {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 10.6, 6), timberMatD);
        rope.rotation.z = Math.PI / 2;
        rope.position.set(0, 3.9 + rowIdx * 0.35, lz);
        gD.add(rope);
        for (let c = 0; c < 5; c++) {
          const cloth = new THREE.Mesh(
            new THREE.PlaneGeometry(0.75, 0.95),
            new THREE.MeshStandardMaterial({ color: lColorsD[(c + rowIdx * 2) % lColorsD.length], side: THREE.DoubleSide, roughness: 0.9 })
          );
          cloth.position.set(-3.1 + c * 1.55, 3.4 + rowIdx * 0.35, lz);
          gD.add(cloth);
          laundryD.push({ mesh: cloth, ph: c * 1.15 + rowIdx * 2.0 });
        }
      });
    
      // Item 5: Tumpukan kayu bakar di tepi dinding
      [[-4.7, -0.8], [4.7, -14.2]].forEach(([lx, lz]) => {
        for (let r = 0; r < 3; r++) {
          for (let k = 0; k < 4 - r; k++) {
            const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.95, 7), timberMatD);
            log.rotation.z = Math.PI / 2;
            log.position.set(lx, 0.12 + r * 0.2, lz + (k - (3 - r) * 0.5) * 0.24);
            gD.add(log);
          }
        }
      });
    
      // Item 6: Pot tanaman terakota + dedaunan
      [[-4.8, 9.8], [4.8, 10.2], [-4.8, -11.2], [4.8, -10.5], [-4.6, -18.2]].forEach(([px, pz]) => {
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.22, 0.42, 10),
          new THREE.MeshStandardMaterial({ color: '#BC6640', roughness: 0.85 })
        );
        pot.position.set(px, 0.21, pz);
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.34, 1),
          new THREE.MeshStandardMaterial({ color: '#568545', roughness: 0.88 })
        );
        bush.position.set(px, 0.55, pz);
        gD.add(pot, bush);
      });
    
      // Item 7: Bangku kayu (2 buah)
      [[-4.5, 7.2, Math.PI / 2], [4.5, 1.5, -Math.PI / 2]].forEach(([bx, bz, ry]) => {
        const bn = new THREE.Group();
        bn.position.set(bx, 0, bz);
        bn.rotation.y = ry;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.52), woodMatC);
        seat.position.y = 0.5;
        const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.45), timberMatD);
        leg1.position.set(-0.7, 0.25, 0);
        const leg2 = leg1.clone();
        leg2.position.x = 0.7;
        bn.add(seat, leg1, leg2);
        gD.add(bn);
      });
    
      // Item 8: Tong kayu & peti pasar
      [[-4.4, -7.2], [4.4, 8.8], [-3.8, -15.5]].forEach(([bx, bz]) => {
        const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.82, 10), woodMatC);
        brl.position.set(bx, 0.41, bz);
        const crt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.68), timberMatD);
        crt.position.set(bx + (bx < 0 ? 0.55 : -0.55), 0.29, bz + 0.55);
        gD.add(brl, crt);
      });
    
      // Item 9: Pohon kecil di ujung dan samping gang
      const treesD = [];
      [[-5.2, -21.2], [5.4, -20.8], [10.5, -5.2]].forEach(([tx, tz], i) => {
        const tr = addSimpleTree(gD, tx, 0, tz, 0.95, '#4F7D44', '#5A3E28');
        treesD.push({ crown: tr.crown, ph: i * 1.4 });
      });
    
      // Item 10: Tiang lentera di dua sisi gang (8 tiang, menyala berurutan + 4 PointLight termotivasi)
      const lanternsD = [];
      const lanternLightsD = [];
      const lanternCoordsD = [
        [-4.6, 11.0], [4.6, 8.5], [-4.6, 2.5], [4.6, -1.5],
        [-4.6, -6.5], [4.6, -10.5], [-4.6, -15.5], [4.6, -18.5],
      ];
      lanternCoordsD.forEach(([lx, lz], idx) => {
        const lg = new THREE.Group();
        lg.position.set(lx, 0, lz);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.55, 6), timberMatD);
        post.position.y = 1.78;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.09), timberMatD);
        arm.position.set(lx < 0 ? 0.34 : -0.34, 3.45, 0);
        const gMat = new THREE.MeshStandardMaterial({
          color: '#D8CDB8',
          emissive: '#FFAA3B',
          emissiveIntensity: 0.0,
          roughness: 0.3,
        });
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.32), gMat);
        glass.position.set(lx < 0 ? 0.65 : -0.65, 3.16, 0);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 4), timberMatD);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(lx < 0 ? 0.65 : -0.65, 3.46, 0);
        lg.add(post, arm, glass, cap);
        gD.add(lg);
        lanternsD.push({ mat: gMat, delay: idx * 0.2, ph: idx * 1.7 });
    
        // Pasang PointLight hangat pada tiap pasangan lentera (4 lampu)
        if (idx % 2 === 0) {
          const pl = new THREE.PointLight('#FFAB44', 0, 14, 1.5);
          pl.position.set(lx < 0 ? lx + 0.65 : lx - 0.65, 3.1, lz);
          gD.add(pl);
          lanternLightsD.push({ light: pl, delay: idx * 0.2, ph: idx * 1.7 });
        }
      });
    
      // Item 11: Tungku api luar berbatu + bara menyala + 20 percik api naik (waspada api!)
      const hearthD = new THREE.Group();
      hearthD.position.set(-2.9, 0, -4.2);
      gD.add(hearthD);
      const hearthRing = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 0.52, 10), wallMatsD[2]);
      hearthRing.position.y = 0.26;
      const emberMatD = new THREE.MeshBasicMaterial({ color: '#FF5A16' });
      const emberBed = new THREE.Mesh(new THREE.CircleGeometry(0.56, 10), emberMatD);
      emberBed.rotation.x = -Math.PI / 2;
      emberBed.position.y = 0.53;
      const flameMatD = new THREE.MeshBasicMaterial({ color: '#FFB038', transparent: true, opacity: 0.88 });
      const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 7), flameMatD);
      flameCone.position.y = 0.95;
      hearthD.add(hearthRing, emberBed, flameCone);
    
      const fireLightD = new THREE.PointLight('#FF7A26', 0, 13, 1.5);
      fireLightD.position.set(-2.9, 1.35, -4.2);
      gD.add(fireLightD);
    
      const sparksD = [];
      const sparkMatD = new THREE.MeshBasicMaterial({ color: '#FFCA52' });
      const sparkGeoD = new THREE.SphereGeometry(0.045, 6, 6);
      for (let i = 0; i < 20; i++) {
        const sp = new THREE.Mesh(sparkGeoD, sparkMatD);
        gD.add(sp);
        sparksD.push({
          mesh: sp,
          ph: i / 20,
          rad: 0.12 + randRange(rngD, 0, 0.34),
          ang: randRange(rngD, 0, Math.PI * 2),
          driftX: randRange(rngD, -0.45, 0.65),
          driftZ: randRange(rngD, -0.45, 0.45),
        });
      }
    
      // Item 12: Kabut pagi tipis melayang rendah di gang (pudar saat senja)
      const mistLayersD = [];
      const mistMatD = new THREE.MeshBasicMaterial({ color: '#E8F0F8', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
      for (let i = 0; i < 5; i++) {
        const mp = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 3.2), mistMatD);
        mp.position.set(0, 1.6, 9 - i * 6.5);
        gD.add(mp);
        mistLayersD.push({ mesh: mp, x0: (i % 2 === 0 ? -0.6 : 0.6), ph: i * 1.3 });
      }
    
      // Kartu Info Set D (aksen oranye)
      const cardD = createInfoCard(
        'DUNIA TANPA BETON',
        ['Kota kayu, bata, dan batu rendah', 'Rentan api, lapuk, minim listrik'],
        '#FF8A3D'
      );
      gD.add(cardD);
    
      const _cMorningSky = new THREE.Color('#9ECAF0');
      const _cDuskSky = new THREE.Color('#E88952');
      const _cNightSky = new THREE.Color('#18243E');
      const _cMorningSun = new THREE.Color('#FFF4D6');
      const _cDuskSun = new THREE.Color('#FF9447');
      const _cNightMoon = new THREE.Color('#5A78A8');
      const _cCurSkyD = new THREE.Color();
      const _cCurSunD = new THREE.Color();
      const _cCurGroundD = new THREE.Color();
    
      function applySetD(t) {
        const active = t >= WINDOWS.D[0] - 0.15 && t <= WINDOWS.D[1] + 0.15;
        gD.visible = active;
        if (!active) return;
    
        // Siklus satu hari: pagi cerah (64.7–67.8) → senja keemasan (67.8–69.5) → malam berlentera (69.5–71.5)
        const toDusk = smoothRange(t, 67.1, 68.7);
        const toNight = smoothRange(t, 68.7, 70.1);
    
        _cCurSkyD.copy(_cMorningSky).lerp(_cDuskSky, toDusk).lerp(_cNightSky, toNight);
        _cCurSunD.copy(_cMorningSun).lerp(_cDuskSun, toDusk).lerp(_cNightMoon, toNight);
        _cCurGroundD.set('#A8957C').lerp(new THREE.Color('#6E4E3A'), toDusk).lerp(new THREE.Color('#1B2233'), toNight);
    
        const hemiInt = lerp(lerp(1.18, 0.85, toDusk), 0.36, toNight);
        const sunInt = lerp(lerp(1.9, 1.45, toDusk), 0.38, toNight);
        const sunY = lerp(lerp(32, 11, toDusk), 18, toNight);
        const sunX = lerp(-18, 22, smoothRange(t, 64.7, 69.5));
    
        applyEnvRig(
          SET_X.D,
          '#' + _cCurSkyD.getHexString(),
          '#' + _cCurGroundD.getHexString(),
          hemiInt,
          '#' + _cCurSunD.getHexString(),
          sunInt,
          [sunX, sunY, -14],
          '#' + _cCurSkyD.getHexString()
        );
    
        skyPlaneMatD.color.copy(_cCurSkyD);
        horizonSilMatD.opacity = lerp(0.28, 0.85, toNight);
    
        // Kabut pagi tipis pudar menjelang senja
        const mistAlpha = (1 - toDusk) * 0.22;
        mistMatD.opacity = mistAlpha;
        for (let i = 0; i < mistLayersD.length; i++) {
          const ml = mistLayersD[i];
          ml.mesh.visible = mistAlpha > 0.01;
          ml.mesh.position.x = ml.x0 + Math.sin(t * 0.85 + ml.ph) * 0.9;
        }
    
        // Lentera menyala satu per satu mulai senja → malam
        for (let i = 0; i < lanternsD.length; i++) {
          const lt = lanternsD[i];
          const on = smoothRange(t, 68.1 + lt.delay, 68.7 + lt.delay);
          const flick = 0.9 + Math.sin(t * 11.0 + lt.ph) * 0.1;
          lt.mat.emissiveIntensity = on * 2.4 * flick;
        }
        for (let i = 0; i < lanternLightsD.length; i++) {
          const ll = lanternLightsD[i];
          const on = smoothRange(t, 68.1 + ll.delay, 68.8 + ll.delay);
          ll.light.intensity = on * (3.4 + Math.sin(t * 9.5 + ll.ph) * 0.35);
        }
    
        // Jendela rumah menyala hangat
        for (let i = 0; i < windowMatsD.length; i++) {
          const wm = windowMatsD[i];
          const on = smoothRange(t, 68.3 + wm.delay, 69.1 + wm.delay);
          wm.mat.emissiveIntensity = on * (1.35 + Math.sin(t * 6.5 + wm.ph) * 0.12);
        }
    
        // Tungku api luar & percik api naik (waspada api terasa kuat di senja/malam)
        const fireOn = smoothRange(t, 67.5, 69.2);
        const fireFlick = 0.86 + Math.sin(t * 17.5) * 0.14;
        flameCone.scale.set(0.75 + fireOn * 0.35, (0.45 + fireOn * 0.85) * fireFlick, 0.75 + fireOn * 0.35);
        flameMatD.opacity = 0.35 + fireOn * 0.58;
        fireLightD.intensity = (0.4 + fireOn * 3.8) * fireFlick;
    
        for (let i = 0; i < sparksD.length; i++) {
          const sp = sparksD[i];
          const u = (t * 0.75 + sp.ph) % 1;
          sp.mesh.visible = fireOn > 0.05;
          if (sp.mesh.visible) {
            sp.mesh.position.set(
              -2.9 + Math.cos(sp.ang + u * 4.0) * sp.rad + u * sp.driftX,
              0.62 + u * 3.8,
              -4.2 + Math.sin(sp.ang + u * 4.0) * sp.rad + u * sp.driftZ
            );
            sp.mesh.scale.setScalar((1 - u) * (0.65 + fireOn * 0.65));
          }
        }
    
        // Ambient bergerak: jemuran berkibar, pepohonan, asap cerobong
        for (let i = 0; i < laundryD.length; i++) {
          laundryD[i].mesh.rotation.x = Math.sin(t * 2.8 + laundryD[i].ph) * 0.2;
        }
        for (let i = 0; i < treesD.length; i++) {
          treesD[i].crown.rotation.z = Math.sin(t * 1.6 + treesD[i].ph) * 0.035;
        }
        for (let i = 0; i < chimneySmokesD.length; i++) {
          const sm = chimneySmokesD[i];
          const u = (t * 0.34 + sm.ph) % 1;
          sm.mesh.position.set(sm.x0 + u * 1.1, sm.y0 + u * 3.2, sm.z0 - u * 0.6);
          sm.mesh.scale.setScalar(0.5 + u * 1.4);
          sm.mat.opacity = Math.sin(u * Math.PI) * lerp(0.32, 0.16, toNight);
        }
    
        updateCardBillboard(cardD, t, SET_X.D, cardWindowAlpha(t, 65.4, 70.2, 0.45));
      }
    
          // ==========================================================================
      // SET E (71.5 – 89.3) — PLAZA SKALA GLOBAL TERANG DI TEPI KOTA
      // Kontrak CAM: Hero 1 di (-3, 0, -4), Hero 2 Timbangan di (6, 0, -8)
      // ==========================================================================
      const rngE = makePrng(505);
    
      // 1. Plaza bundar berbatas (pola lingkaran konsentris + tepian taman melingkar)
      const plazaTexE = makeCanvasTex(1024, 1024, (ctx, w, h) => {
        const cx = w * 0.5;
        const cy = h * 0.5;
        ctx.fillStyle = '#D5CFC4';
        ctx.fillRect(0, 0, w, h);
        const rings = [
          { r: 490, col: '#B9B2A5' },
          { r: 455, col: '#DDD7CC' },
          { r: 375, col: '#CFC8BB' },
          { r: 300, col: '#E3DDD2' },
          { r: 220, col: '#C7C0B3' },
          { r: 145, col: '#E5DFD5' },
          { r: 70, col: '#B5AEA0' },
        ];
        rings.forEach((rg) => {
          ctx.beginPath();
          ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
          ctx.fillStyle = rg.col;
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(92, 86, 78, 0.28)';
          ctx.stroke();
        });
        // Garis radial ubin plaza
        ctx.strokeStyle = 'rgba(92, 86, 78, 0.22)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
          ctx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
          ctx.stroke();
        }
      });
    
      const baseGrassE = new THREE.Mesh(
        new THREE.CylinderGeometry(42, 43, 0.8, 48),
        new THREE.MeshStandardMaterial({ color: '#6E9B52', roughness: 0.92 })
      );
      baseGrassE.position.set(2, -0.45, -4);
      gE.add(baseGrassE);
    
      const plazaDiscE = new THREE.Mesh(
        new THREE.CylinderGeometry(23.5, 24.0, 0.42, 64),
        new THREE.MeshStandardMaterial({ map: plazaTexE, roughness: 0.8 })
      );
      plazaDiscE.position.set(2, -0.04, -4);
      gE.add(plazaDiscE);
    
      // Tepian taman bundar & dinding duduk rendah di tepi plaza
      const curbMatE = new THREE.MeshStandardMaterial({ color: '#E2DDD4', roughness: 0.78 });
      const hedgeMatE = new THREE.MeshStandardMaterial({ color: '#4E8242', roughness: 0.88 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        // Biarkan celah masuk di sisi timur (+X) untuk gerbang transisi
        if (Math.abs(Math.sin(a)) < 0.22 && Math.cos(a) > 0.8) continue;
        const bx = 2 + Math.cos(a) * 23.8;
        const bz = -4 + Math.sin(a) * 23.8;
        const seg = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.75, 1.35, 2, 0.12), curbMatE);
        seg.position.set(bx, 0.38, bz);
        seg.rotation.y = -a + Math.PI / 2;
        gE.add(seg);
    
        const hdg = new THREE.Mesh(new RoundedBoxGeometry(6.0, 0.85, 1.6, 2, 0.25), hedgeMatE);
        hdg.position.set(2 + Math.cos(a) * 25.5, 0.45, -4 + Math.sin(a) * 25.5);
        hdg.rotation.y = -a + Math.PI / 2;
        gE.add(hdg);
      }
    
      // 2. Backdrop skyline siang cerah (4 sisi, menutup seluruh horizon)
      const skyTexE = makeSkyBackdropTex(
        '#6FB3EC',
        '#B5DAF6',
        '#E8F1F8',
        { x: 0.22, y: 0.24, r: 0.44, core: 'rgba(255,254,244,0.96)', halo: 'rgba(255,244,210,0.42)', cloudColor: 'rgba(255,255,255,0.75)' },
        { type: 'skyline', farColor: '#8CA6BE', nearColor: '#738A9E' },
        511
      );
      const skyMatE = new THREE.MeshBasicMaterial({ map: skyTexE, side: THREE.DoubleSide });
      [
        [2, 30, -48, 150, 72, 0],
        [-46, 30, -4, 130, 72, Math.PI / 2],
        [52, 30, -4, 130, 72, -Math.PI / 2],
        [2, 30, 42, 150, 72, Math.PI],
      ].forEach(([sx, sy, sz, sw, sh, ry]) => {
        const bp = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), skyMatE);
        bp.position.set(sx, sy, sz);
        bp.rotation.y = ry;
        gE.add(bp);
      });
    
      // 3. Deretan gedung kota rendah-sedang mengelilingi belakang & samping plaza sebagai dinding latar
      const cityPaletteE = ['#B2BAC2', '#9FA9B2', '#C5CBD1', '#95A2AD', '#B8B5AE'];
      const roofCapMatE = new THREE.MeshStandardMaterial({ color: '#7D8790', roughness: 0.85 });
      for (let i = 0; i < 18; i++) {
        const a = lerp(-Math.PI * 0.92, Math.PI * 0.14, i / 17);
        const rad = 31.5 + (i % 3) * 3.2;
        const gx = 2 + Math.cos(a) * rad;
        const gz = -4 + Math.sin(a) * rad;
        const w = 6.2 + (i % 3) * 1.8;
        const h = 11.0 + ((i * 7) % 11) * 1.45;
        const d = 6.0 + (i % 2) * 1.6;
        const fTex = makeFacadeTex(cityPaletteE[i % cityPaletteE.length], '#FFF0C2', 4, Math.max(4, Math.round(h * 0.48)), 520 + i * 13);
        const bld = new THREE.Group();
        bld.position.set(gx, 0, gz);
        bld.lookAt(2, 0, -4);
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.74 }));
        body.position.y = h * 0.5;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.45, d + 0.35), roofCapMatE);
        roof.position.y = h + 0.22;
        bld.add(body, roof);
        gE.add(bld);
      }
    
      // Gerbang paviliun melengkung di tepi timur plaza (x=18.5, z=-2) — dilewati kamera menuju planetarium F
      const eastPortalE = new THREE.Group();
      eastPortalE.position.set(18.5, 0, -2.0);
      [-4.2, 4.2].forEach((pz) => {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(2.2, 10.2, 1.8, 2, 0.12), curbMatE);
        pil.position.set(0, 5.1, pz);
        eastPortalE.add(pil);
      });
      const pLint = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.4, 10.6, 2, 0.14), new THREE.MeshStandardMaterial({ color: '#4E5B69', roughness: 0.55 }));
      pLint.position.set(0, 10.4, 0);
      eastPortalE.add(pLint);
      gE.add(eastPortalE);
    
      // Pepohonan taman mengelilingi tepian plaza
      const treesE = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.24;
        if (Math.abs(Math.sin(a)) < 0.26 && Math.cos(a) > 0.78) continue;
        const tr = addSimpleTree(
          gE,
          2 + Math.cos(a) * 26.8,
          0.0,
          -4 + Math.sin(a) * 26.8,
          1.05 + (i % 3) * 0.16,
          i % 2 === 0 ? '#5D9B4C' : '#4E8B44'
        );
        treesE.push({ crown: tr.crown, ph: i * 1.1 });
      }
    
      // Bangku taman & tiang lampu plaza
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        const lx = 2 + Math.cos(a) * 20.5;
        const lz = -4 + Math.sin(a) * 20.5;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8), poleMat);
        post.position.set(lx, 2.2, lz);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: '#F5F7FA', roughness: 0.25 }));
        globe.position.set(lx, 4.55, lz);
        gE.add(post, globe);
      }
    
      // 4. HERO 1 — TUMPUKAN BALOK BETON RAKSASA DI (-3, 0, -4) + PENGHITUNG DIGITAL 3D + KUBUS 3 TON
      const stackGrpE = new THREE.Group();
      stackGrpE.position.set(-3.0, 0.17, -4.0);
      gE.add(stackGrpE);
    
      // Landasan bundar pameran Hero 1
      const stackBaseE = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 5.0, 0.45, 32),
        new THREE.MeshStandardMaterial({ color: '#8A929B', roughness: 0.85 })
      );
      stackBaseE.position.y = 0.22;
      stackGrpE.add(stackBaseE);
    
      const concBlockTexE = makeConcreteTex('#A5ACB3', 531);
      const blockMatE1 = new THREE.MeshStandardMaterial({ map: concBlockTexE, roughness: 0.86 });
      const blockMatE2 = new THREE.MeshStandardMaterial({ map: concBlockTexE, color: '#BCC2C8', roughness: 0.82 });
      const blockGeoE = new RoundedBoxGeometry(1.48, 0.92, 1.48, 2, 0.06);
    
      // 14 lapis tumpukan balok beton piramida bertingkat (total tinggi ~13.8m)
      const stackBlocksE = [];
      for (let ly = 0; ly < 14; ly++) {
        const gridN = ly < 4 ? 4 : (ly < 9 ? 3 : 2);
        const span = (gridN - 1) * 1.54;
        const yTarget = 0.92 + ly * 0.95;
        for (let gx = 0; gx < gridN; gx++) {
          for (let gz = 0; gz < gridN; gz++) {
            const bx = -span * 0.5 + gx * 1.54 + randRange(rngE, -0.04, 0.04);
            const bz = -span * 0.5 + gz * 1.54 + randRange(rngE, -0.04, 0.04);
            const m = new THREE.Mesh(blockGeoE, (ly + gx + gz) % 2 === 0 ? blockMatE1 : blockMatE2);
            m.position.set(bx, yTarget, bz);
            m.rotation.y = randRange(rngE, -0.05, 0.05);
            stackGrpE.add(m);
            stackBlocksE.push({
              mesh: m,
              yTarget,
              delay: (ly / 14) * 5.2 + ((gx + gz) / (gridN * 2)) * 0.35,
            });
          }
        }
      }
    
      // Penghitung digital 3D melayang (0 -> 30.000.000.000, format Indonesia)
      const counterCanvasE = document.createElement('canvas');
      counterCanvasE.width = 640;
      counterCanvasE.height = 192;
      const counterCtxE = counterCanvasE.getContext('2d');
      const counterTexE = new THREE.CanvasTexture(counterCanvasE);
      counterTexE.colorSpace = THREE.SRGBColorSpace;
      let lastCounterStrE = '';
    
      function drawCounterE(valBillion) {
        const clamped = Math.max(0, Math.min(30000000000, Math.round(valBillion)));
        const formatted = clamped.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        if (formatted === lastCounterStrE) return;
        lastCounterStrE = formatted;
        const ctx = counterCtxE;
        const w = 640;
        const h = 192;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(18, 28, 40, 0.92)';
        ctx.beginPath();
        ctx.roundRect(8, 8, w - 16, h - 16, 20);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#4FD17B';
        ctx.stroke();
    
        ctx.fillStyle = '#4FD17B';
        ctx.font = '700 24px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PRODUKSI BETON GLOBAL PER TAHUN', w * 0.5, 44);
    
        ctx.fillStyle = '#F7FBFF';
        ctx.font = '800 56px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(formatted, w * 0.5, 108);
    
        ctx.fillStyle = '#CBD7E3';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        ctx.fillText('TON / TAHUN', w * 0.5, 158);
        counterTexE.needsUpdate = true;
      }
      drawCounterE(0);
    
      const counterBoardGrpE = new THREE.Group();
      counterBoardGrpE.position.set(0, 5.2, 3.6);
      const counterFrameE = new THREE.Mesh(
        new RoundedBoxGeometry(5.55, 1.72, 0.16, 2, 0.06),
        new THREE.MeshStandardMaterial({ color: '#1F2A36', roughness: 0.45, metalness: 0.35 })
      );
      const counterScreenE = new THREE.Mesh(
        new THREE.PlaneGeometry(5.35, 1.6),
        new THREE.MeshBasicMaterial({ map: counterTexE, transparent: true })
      );
      counterScreenE.position.z = 0.09;
      counterBoardGrpE.add(counterFrameE, counterScreenE);
      stackGrpE.add(counterBoardGrpE);
    
      // Kubus beton 3 ton melayang di samping Hero 1 + label "3 ton / orang / tahun" + siluet manusia pembanding
      const cube3TonGrpE = new THREE.Group();
      cube3TonGrpE.position.set(-6.9, 0.17, -1.2);
      gE.add(cube3TonGrpE);
    
      const cubePedestalE = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.7, 0.32, 20),
        new THREE.MeshStandardMaterial({ color: '#9BA3AC', roughness: 0.8 })
      );
      cubePedestalE.position.y = 0.16;
      cube3TonGrpE.add(cubePedestalE);
    
      const cube3TonMeshE = new THREE.Mesh(
        new RoundedBoxGeometry(1.55, 1.55, 1.55, 3, 0.07),
        new THREE.MeshStandardMaterial({ map: concBlockTexE, color: '#B4BCC4', roughness: 0.8 })
      );
      cube3TonMeshE.position.y = 2.45;
      cube3TonGrpE.add(cube3TonMeshE);
    
      // Siluet figur manusia sederhana tinggi 1.7m di samping kubus 3 ton sebagai skala pembanding
      const humanMatE = new THREE.MeshStandardMaterial({ color: '#2F465C', roughness: 0.6 });
      const humBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.15, 10), humanMatE);
      humBody.position.set(1.25, 0.9, 0.35);
      const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), humanMatE);
      humHead.position.set(1.25, 1.66, 0.35);
      cube3TonGrpE.add(humBody, humHead);
    
      const label3TonTexE = makeCanvasTex(448, 112, (ctx, w, h) => {
        ctx.fillStyle = 'rgba(20, 32, 46, 0.9)';
        ctx.beginPath();
        ctx.roundRect(6, 6, w - 12, h - 12, 16);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#4FD17B';
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 34px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('3 ton / orang / tahun', w * 0.5, h * 0.5);
      });
      const label3TonMeshE = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 0.75),
        new THREE.MeshBasicMaterial({ map: label3TonTexE, transparent: true })
      );
      label3TonMeshE.position.set(0.1, 4.15, 0.45);
      label3TonMeshE.rotation.y = 0.28;
      cube3TonGrpE.add(label3TonMeshE);
    
      // 5. HERO 2 — TIMBANGAN RAKSASA DI (6, 0, -8): MASSA BUATAN 60% VS BIOMASSA + BUSUR 2020/2030/2035
      const scaleGrpE = new THREE.Group();
      scaleGrpE.position.set(6.0, 0.17, -8.0);
      gE.add(scaleGrpE);
    
      const brassMatE = new THREE.MeshStandardMaterial({ color: '#C8A252', metalness: 0.55, roughness: 0.36 });
      const darkSteelMatE = new THREE.MeshStandardMaterial({ color: '#394654', metalness: 0.5, roughness: 0.45 });
    
      // Pedestal & tiang utama timbangan
      const scPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.1, 24), new THREE.MeshStandardMaterial({ color: '#8F98A1', roughness: 0.8 }));
      scPlinth.position.y = 0.55;
      const scPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.82, 8.6, 16), darkSteelMatE);
      scPillar.position.y = 5.0;
      const scHub = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.9, 18), brassMatE);
      scHub.rotation.x = Math.PI / 2;
      scHub.position.y = 9.2;
      scaleGrpE.add(scPlinth, scPillar, scHub);
    
      // Busur penanda garis tahun 2020 / 2030 / 2035 di belakang titik tumpu
      const arcDialTexE = makeCanvasTex(640, 320, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const cx = w * 0.5;
        const cy = h * 0.92;
        const rOut = 265;
        const rIn = 185;
    
        // Busur dasar terang
        ctx.beginPath();
        ctx.arc(cx, cy, rOut, Math.PI * 1.18, Math.PI * 1.82);
        ctx.arc(cx, cy, rIn, Math.PI * 1.82, Math.PI * 1.18, true);
        ctx.closePath();
        ctx.fillStyle = 'rgba(20, 30, 44, 0.88)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#C8A252';
        ctx.stroke();
    
        // Tanda tick & label tahun: 2020 (kanan), 2030 (tengah-kiri), 2035 (kiri)
        // Arah jarum atas mengikuti rotasi lengan: -0.24 rad (kanan = 2020), +0.06 (2030), +0.28 (kiri = 2035)
        const ticks = [
          { ang: Math.PI * 1.72, lbl: '2020', col: '#7AE28E' },
          { ang: Math.PI * 1.47, lbl: '2030', col: '#FFE07A' },
          { ang: Math.PI * 1.28, lbl: '2035', col: '#FF8A5C' },
        ];
        ticks.forEach((tk) => {
          const x1 = cx + Math.cos(tk.ang) * (rIn + 6);
          const y1 = cy + Math.sin(tk.ang) * (rIn + 6);
          const x2 = cx + Math.cos(tk.ang) * (rOut - 6);
          const y2 = cy + Math.sin(tk.ang) * (rOut - 6);
          ctx.strokeStyle = tk.col;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
    
          const tx = cx + Math.cos(tk.ang) * ((rIn + rOut) * 0.52);
          const ty = cy + Math.sin(tk.ang) * ((rIn + rOut) * 0.52) - 4;
          ctx.fillStyle = tk.col;
          ctx.font = '800 38px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tk.lbl, tx, ty);
        });
      });
    
      const arcDialMeshE = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 3.6),
        new THREE.MeshBasicMaterial({ map: arcDialTexE, transparent: true, side: THREE.DoubleSide })
      );
      arcDialMeshE.position.set(0, 10.75, -0.78);
      scaleGrpE.add(arcDialMeshE);
    
      // Lengan timbangan & jarum penunjuk tahun
      const ARM_HALF_E = 4.55;
      const beamGrpE = new THREE.Group();
      beamGrpE.position.set(0, 9.2, 0);
      scaleGrpE.add(beamGrpE);
    
      const beamBarE = new THREE.Mesh(new RoundedBoxGeometry(ARM_HALF_E * 2 + 0.9, 0.44, 0.56, 2, 0.08), darkSteelMatE);
      const beamTrimE = new THREE.Mesh(new THREE.BoxGeometry(ARM_HALF_E * 2 + 0.4, 0.1, 0.62), brassMatE);
      const needleE = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.75, 6), new THREE.MeshStandardMaterial({ color: '#FF6A3D', emissive: '#992A08', emissiveIntensity: 0.45 }));
      needleE.position.set(0, 1.45, -0.35);
      beamGrpE.add(beamBarE, beamTrimE, needleE);
    
      // Helper membuat gantungan & piring timbangan
      const makeScalePanE = () => {
        const pg = new THREE.Group();
        const rodL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.3, 6), brassMatE);
        rodL.position.set(-0.9, -1.65, 0);
        rodL.rotation.z = -0.26;
        const rodR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.3, 6), brassMatE);
        rodR.position.set(0.9, -1.65, 0);
        rodR.rotation.z = 0.26;
        const rodB = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.3, 6), brassMatE);
        rodB.position.set(0, -1.65, -0.9);
        rodB.rotation.x = 0.26;
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 1.85, 0.32, 24), brassMatE);
        dish.position.y = -3.25;
        pg.add(rodL, rodR, rodB, dish);
        return pg;
      };
    
      // Piring KIRI (-X): Menara-menara beton (massa buatan manusia 60%)
      const leftPanE = makeScalePanE();
      scaleGrpE.add(leftPanE);
      const leftTowersGrpE = new THREE.Group();
      leftTowersGrpE.position.y = -3.08;
      leftPanE.add(leftTowersGrpE);
    
      const miniConcTexE = makeFacadeTex('#9AA4AD', '#FFE5A6', 3, 7, 541);
      const miniTowerMatE = new THREE.MeshStandardMaterial({ map: miniConcTexE, roughness: 0.72 });
      const miniTowerSpecsE = [
        [0.0, 0.0, 0.95, 3.3, 0.95],
        [-0.95, 0.45, 0.78, 2.5, 0.78],
        [0.92, 0.35, 0.76, 2.8, 0.76],
        [-0.55, -0.88, 0.74, 2.2, 0.74],
        [0.65, -0.82, 0.82, 2.0, 0.82],
        [0.0, 1.05, 0.68, 1.65, 0.68],
      ];
      const miniTowersE = [];
      miniTowerSpecsE.forEach(([tx, tz, tw, th, td], idx) => {
        const tm = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), miniTowerMatE);
        tm.position.set(tx, th * 0.5, tz);
        leftTowersGrpE.add(tm);
        miniTowersE.push({ mesh: tm, h: th, delay: idx * 0.25 });
      });
    
      // Piring KANAN (+X): Bola hijau biomassa (hutan & ekosistem)
      const rightPanE = makeScalePanE();
      scaleGrpE.add(rightPanE);
      const bioGrpE = new THREE.Group();
      bioGrpE.position.y = -3.08;
      rightPanE.add(bioGrpE);
    
      const bioSphereE = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.58, 2),
        new THREE.MeshStandardMaterial({ color: '#459C48', roughness: 0.82 })
      );
      bioSphereE.position.y = 1.55;
      bioGrpE.add(bioSphereE);
    
      // Rumpun dedaunan & pohon kecil menyelimuti bola biomassa
      const leafMatE1 = new THREE.MeshStandardMaterial({ color: '#63B856', roughness: 0.8 });
      const leafMatE2 = new THREE.MeshStandardMaterial({ color: '#2F7D3B', roughness: 0.85 });
      for (let i = 0; i < 14; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
        const theta = i * 2.39996;
        const r = 1.48;
        const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 3) * 0.1, 0), i % 2 === 0 ? leafMatE1 : leafMatE2);
        lf.position.set(
          Math.sin(phi) * Math.cos(theta) * r,
          1.55 + Math.cos(phi) * r,
          Math.sin(phi) * Math.sin(theta) * r
        );
        bioGrpE.add(lf);
      }
    
      // Label kecil bawah tiap piring
      const makeMiniTagE = (txt, accent) => makeCanvasTex(320, 80, (ctx, w, h) => {
        ctx.fillStyle = 'rgba(18, 26, 36, 0.88)';
        ctx.beginPath();
        ctx.roundRect(4, 4, w - 8, h - 8, 12);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, w * 0.5, h * 0.5);
      });
      const tagBuiltE = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.65),
        new THREE.MeshBasicMaterial({ map: makeMiniTagE('MASSA BUATAN', '#FFB35C'), transparent: true })
      );
      tagBuiltE.position.set(0, -3.72, 1.55);
      leftPanE.add(tagBuiltE);
    
      const tagBioE = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.65),
        new THREE.MeshBasicMaterial({ map: makeMiniTagE('BIOMASSA BUMI', '#57D674'), transparent: true })
      );
      tagBioE.position.set(0, -3.72, 1.55);
      rightPanE.add(tagBioE);
    
      // 6. Ambient bergerak Set E: awan siang, burung, daun beterbangan
      const cloudsE = [];
      const cloudMatE = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.78 });
      for (let i = 0; i < 6; i++) {
        const cg = new THREE.Group();
        const x0 = -30 + i * 15;
        cg.position.set(x0, 29 + (i % 3) * 3.0, -36 - (i % 2) * 5);
        for (let p = 0; p < 3; p++) {
          const pf = new THREE.Mesh(new THREE.SphereGeometry(2.5 + p * 0.35, 10, 8), cloudMatE);
          pf.scale.set(2.0, 0.55, 0.7);
          pf.position.set((p - 1) * 2.8, (p % 2) * 0.4, 0);
          cg.add(pf);
        }
        gE.add(cg);
        cloudsE.push({ mesh: cg, x0, speed: 0.45 + (i % 3) * 0.15 });
      }
    
      const birdsE = [];
      const birdMatE = new THREE.MeshBasicMaterial({ color: '#394A5A' });
      for (let i = 0; i < 5; i++) {
        const bg = new THREE.Group();
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.16), birdMatE);
        wL.position.x = -0.28;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.16), birdMatE);
        wR.position.x = 0.28;
        bg.add(wL, wR);
        gE.add(bg);
        birdsE.push({ root: bg, wL, wR, x0: -22 + i * 8.5, y0: 18 + (i % 2) * 2.5, z0: -14 - i * 3.0, ph: i * 1.3 });
      }
    
      const leavesE = [];
      const leafFlyGeoE = new THREE.PlaneGeometry(0.24, 0.14);
      const leafFlyMatE = new THREE.MeshStandardMaterial({ color: '#65B552', side: THREE.DoubleSide, roughness: 0.8 });
      for (let i = 0; i < 18; i++) {
        const lf = new THREE.Mesh(leafFlyGeoE, leafFlyMatE);
        gE.add(lf);
        leavesE.push({
          mesh: lf,
          x0: randRange(rngE, -16, 18),
          y0: randRange(rngE, 1.5, 8.5),
          z0: randRange(rngE, -14, 10),
          spd: 0.5 + randRange(rngE, 0, 0.7),
          ph: randRange(rngE, 0, Math.PI * 2),
        });
      }
    
      // Kartu Info Set E (aksen hijau)
      const cardE = createInfoCard(
        'SKALA GLOBAL',
        ['30 miliar ton beton per tahun', '60 persen massa buatan manusia'],
        '#4FD17B'
      );
      gE.add(cardE);
    
      function applySetE(t) {
        const active = t >= WINDOWS.E[0] - 0.15 && t <= WINDOWS.E[1] + 0.15;
        gE.visible = active;
        if (!active) return;
    
        const te = Math.max(0, t - WINDOWS.E[0]);
        if (t >= WINDOWS.E[0] && t < WINDOWS.E[1]) {
          applyEnvRig(SET_X.E, '#7FC2F2', '#B8C4A8', 1.24, '#FFF7E2', 2.05, [24, 38, 22], '#7FC2F2');
        }
    
        // Hero 1: tumpukan balok beton tumbuh bertingkat + penghitung digital 0 -> 30.000.000.000
        for (let i = 0; i < stackBlocksE.length; i++) {
          const sb = stackBlocksE[i];
          const u = clamp01((te - sb.delay) / 0.85);
          sb.mesh.visible = u > 0.01;
          if (sb.mesh.visible) {
            const s = smooth(u);
            sb.mesh.position.y = sb.yTarget + (1 - s) * 4.5;
            sb.mesh.scale.setScalar(0.35 + 0.65 * s);
          }
        }
        const countProg = smoothRange(t, 71.8, 79.8);
        drawCounterE(countProg * 30000000000);
        counterBoardGrpE.position.y = 4.8 + countProg * 4.4 + Math.sin(t * 2.2) * 0.12;
    
        // Kubus beton 3 ton melayang & berputar halus
        cube3TonMeshE.position.y = 2.45 + Math.sin(t * 2.0) * 0.22;
        cube3TonMeshE.rotation.y = t * 0.48;
        cube3TonMeshE.rotation.x = Math.sin(t * 1.1) * 0.12;
    
        // Hero 2: timbangan raksasa miring progresif 71.5–88.7 (melintasi seimbang di ±2032 sekitar t=84.2)
        // tilt negatif = piring kanan (biomassa) lebih berat; tilt positif = piring kiri (beton) melewati biomassa
        const tiltU = smoothRange(t, 73.0, 88.4);
        const tilt = lerp(-0.24, 0.30, tiltU);
        beamGrpE.rotation.z = tilt;
    
        // Posisi piring kiri (-ARM_HALF_E) dan kanan (+ARM_HALF_E) tetap tegak lurus gravitasi
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);
        leftPanE.position.set(-ARM_HALF_E * cosT, 9.2 - ARM_HALF_E * sinT, 0);
        rightPanE.position.set(ARM_HALF_E * cosT, 9.2 + ARM_HALF_E * sinT, 0);
    
        // Menara beton di piring kiri tumbuh makin tinggi mengikuti penambahan massa buatan
        const growthBuilt = smoothRange(t, 76.0, 87.5);
        for (let i = 0; i < miniTowersE.length; i++) {
          const mt = miniTowersE[i];
          const scY = 0.55 + smoothRange(growthBuilt, i * 0.08, 0.55 + i * 0.08) * 0.65;
          mt.mesh.scale.y = scY;
          mt.mesh.position.y = mt.h * scY * 0.5;
        }
        bioGrpE.rotation.y = t * 0.22;
    
        // Ambient bergerak: awan, burung, pepohonan, daun beterbangan
        for (let i = 0; i < cloudsE.length; i++) {
          cloudsE[i].mesh.position.x = cloudsE[i].x0 + te * cloudsE[i].speed;
        }
        for (let i = 0; i < treesE.length; i++) {
          treesE[i].crown.rotation.z = Math.sin(t * 1.8 + treesE[i].ph) * 0.036;
        }
        for (let i = 0; i < birdsE.length; i++) {
          const b = birdsE[i];
          b.root.position.set(b.x0 + te * 1.15, b.y0 + Math.sin(t * 2.1 + b.ph) * 0.5, b.z0 + Math.cos(t * 0.7 + b.ph) * 1.5);
          const fl = Math.sin(t * 8.2 + b.ph) * 0.45;
          b.wL.rotation.z = fl;
          b.wR.rotation.z = -fl;
        }
        for (let i = 0; i < leavesE.length; i++) {
          const lf = leavesE[i];
          lf.mesh.position.set(
            lf.x0 + Math.sin(t * lf.spd + lf.ph) * 2.4,
            lf.y0 + Math.cos(t * lf.spd * 1.3 + lf.ph) * 0.85,
            lf.z0 + Math.cos(t * lf.spd * 0.8 + lf.ph) * 2.2
          );
          lf.mesh.rotation.set(t * 1.8 + lf.ph, t * 2.2, t * 1.4);
        }
    
        updateCardBillboard(cardE, t, SET_X.E, cardWindowAlpha(t, 72.3, 87.7, 0.45));
      }
    
      // ==========================================================================
      // SET F (89.3 – 104.5) — AULA PLANETARIUM MELINGKAR R=24: JEJAK KARBON & PILIHAN
      // Kontrak CAM: pusat aula & Bumi di (0, 6.8, -4) relatif gF, R = 24
      // ==========================================================================
      const rngF = makePrng(606);
      const HALL_R = 24.0;
      const HALL_Z = -4.0;
      const hallGrpF = new THREE.Group();
      hallGrpF.position.set(0, 0, HALL_Z);
      gF.add(hallGrpF);
    
      // 1. Lantai reflektif gelap mengkilap + strip cahaya lantai melingkar (termotivasi)
      const floorTexF = makeCanvasTex(1024, 1024, (ctx, w, h) => {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
        g.addColorStop(0, '#182233');
        g.addColorStop(0.55, '#101724');
        g.addColorStop(1, '#0A0F18');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    
        ctx.strokeStyle = 'rgba(95, 165, 225, 0.24)';
        ctx.lineWidth = 3;
        [120, 220, 320, 420, 495].forEach((r) => {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(95, 165, 225, 0.14)';
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
          ctx.lineTo(cx + Math.cos(a) * 495, cy + Math.sin(a) * 495);
          ctx.stroke();
        }
      });
      const hallFloorF = new THREE.Mesh(
        new THREE.CircleGeometry(HALL_R + 0.4, 64),
        new THREE.MeshStandardMaterial({ map: floorTexF, roughness: 0.16, metalness: 0.62 })
      );
      hallFloorF.rotation.x = -Math.PI / 2;
      hallGrpF.add(hallFloorF);
    
      // Strip cahaya lantai melingkar terpisah kiri (bersih) vs kanan (karbon)
      const stripLeftMatF = new THREE.MeshBasicMaterial({ color: '#45B8FF' });
      const stripRightMatF = new THREE.MeshBasicMaterial({ color: '#FF7B33' });
      [6.5, 12.2, 18.2, 23.2].forEach((rad) => {
        const sL = new THREE.Mesh(new THREE.RingGeometry(rad - 0.1, rad + 0.1, 48, 1, Math.PI * 0.5, Math.PI), stripLeftMatF);
        sL.rotation.x = -Math.PI / 2;
        sL.position.y = 0.04;
        const sR = new THREE.Mesh(new THREE.RingGeometry(rad - 0.1, rad + 0.1, 48, 1, -Math.PI * 0.5, Math.PI), stripRightMatF);
        sR.rotation.x = -Math.PI / 2;
        sR.position.y = 0.04;
        hallGrpF.add(sL, sR);
      });
    
      // 2. Dinding panel melengkung R=24 + rusuk kolom interior + kubah berbintang titik-titik
      const wallPanelTexF = makeCanvasTex(1024, 512, (ctx, w, h) => {
        ctx.fillStyle = '#121B2B';
        ctx.fillRect(0, 0, w, h);
        const cols = 16;
        const cw = w / cols;
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = c % 2 === 0 ? '#162135' : '#131D2E';
          ctx.fillRect(c * cw + 4, 24, cw - 8, h - 48);
          ctx.strokeStyle = 'rgba(110, 165, 225, 0.28)';
          ctx.lineWidth = 2;
          ctx.strokeRect(c * cw + 6, 26, cw - 12, h - 52);
        }
        ctx.fillStyle = '#203049';
        ctx.fillRect(0, 0, w, 22);
        ctx.fillRect(0, h - 24, w, 24);
      }, 2, 1);
    
      const hallWallF = new THREE.Mesh(
        new THREE.CylinderGeometry(HALL_R, HALL_R, 13.8, 64, 1, true),
        new THREE.MeshStandardMaterial({ map: wallPanelTexF, roughness: 0.58, metalness: 0.25, side: THREE.BackSide })
      );
      hallWallF.position.y = 6.9;
      hallGrpF.add(hallWallF);
    
      // Kubah gelap berbintang titik-titik + kisi koordinat planetarium
      const starDomeTexF = makeCanvasTex(1024, 512, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#070D1A');
        g.addColorStop(0.65, '#0F1A2E');
        g.addColorStop(1, '#16243D');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    
        // Kisi garis langit planetarium sangat halus
        ctx.strokeStyle = 'rgba(120, 175, 235, 0.14)';
        ctx.lineWidth = 1.5;
        for (let y = 64; y < h; y += 84) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        for (let x = 0; x < w; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
    
        // Bintang titik-titik deterministik
        const r = makePrng(613);
        for (let i = 0; i < 620; i++) {
          const lum = 180 + Math.floor(r() * 75);
          const rad = 0.8 + r() * 1.9;
          ctx.fillStyle = `rgba(${lum},${lum + 4},255,${0.45 + r() * 0.55})`;
          ctx.beginPath();
          ctx.arc(r() * w, r() * h * 0.92, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      const starDomeF = new THREE.Mesh(
        new THREE.SphereGeometry(HALL_R + 0.15, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshBasicMaterial({ map: starDomeTexF, side: THREE.BackSide })
      );
      starDomeF.position.y = 13.4;
      hallGrpF.add(starDomeF);
    
      // Kubah aksen langit biru bersih di belahan kiri (-X) untuk beat penutup (101.5–104.5)
      const cleanSkyGlowMatF = new THREE.MeshBasicMaterial({
        color: '#5CC6FF',
        transparent: true,
        opacity: 0.0,
        side: THREE.BackSide,
        depthWrite: false,
      });
      const cleanSkyHalfF = new THREE.Mesh(
        new THREE.CylinderGeometry(HALL_R - 0.3, HALL_R - 0.3, 18.0, 32, 1, true, Math.PI, Math.PI),
        cleanSkyGlowMatF
      );
      cleanSkyHalfF.position.y = 9.0;
      hallGrpF.add(cleanSkyHalfF);
    
      // Kabut asap oranye-abu di belahan kanan (+X) untuk beat penutup
      const smogHalfMatF = new THREE.MeshBasicMaterial({
        color: '#B85428',
        transparent: true,
        opacity: 0.0,
        side: THREE.BackSide,
        depthWrite: false,
      });
      const smogHalfF = new THREE.Mesh(
        new THREE.CylinderGeometry(HALL_R - 0.3, HALL_R - 0.3, 18.0, 32, 1, true, 0, Math.PI),
        smogHalfMatF
      );
      smogHalfF.position.y = 9.0;
      hallGrpF.add(smogHalfF);
    
      // Rusuk struktur & lampu pilar vertikal di dinding aula (16 pilar)
      const ribMatF = new THREE.MeshStandardMaterial({ color: '#24344C', metalness: 0.45, roughness: 0.45 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rx = Math.sin(a) * (HALL_R - 0.4);
        const rz = Math.cos(a) * (HALL_R - 0.4);
        const isLeft = rx < -0.1;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 13.8, 0.7), ribMatF);
        col.position.set(rx, 6.9, rz);
        col.rotation.y = a;
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 12.6, 0.16), isLeft ? stripLeftMatF : stripRightMatF);
        led.position.set(Math.sin(a) * (HALL_R - 0.78), 6.9, Math.cos(a) * (HALL_R - 0.78));
        led.rotation.y = a;
        hallGrpF.add(col, led);
      }
    
      // Panel-panel info melengkung di dinding belakang & samping aula (6 layar lengkung)
      const wallPanelsDefF = [
        { ang: Math.PI * 0.76, title: 'LANGIT BERSIH', stat: 'BETON HIJAU', sub: 'Penangkap karbon & rendah emisi', col: '#58D2FF' },
        { ang: Math.PI * 0.90, title: 'ALTERNATIF', stat: '-60% CO2', sub: 'Pozzolan, slag & bahan bio', col: '#56E09B' },
        { ang: Math.PI * 1.03, title: 'SEMEN GLOBAL', stat: '4 MILIAR TON', sub: 'Produksi klinker setiap tahun', col: '#FFB35C' },
        { ang: Math.PI * 1.16, title: 'EMISI KARBON', stat: '8% CO2 DUNIA', sub: 'Kalsinasi batu kapur 1.450 C', col: '#FF7038' },
        { ang: Math.PI * 1.29, title: 'TANUR PUTAR', stat: '1.450 C', sub: 'CaCO3 -> CaO + CO2 ke udara', col: '#FF8A44' },
        { ang: Math.PI * 0.62, title: 'BEKERJA DALAM DIAM', stat: 'TANPA PUJIAN', sub: 'Menopang semua yang kita pijak', col: '#69C8FF' },
      ];
      wallPanelsDefF.forEach((wp) => {
        const pTex = makeCanvasTex(512, 288, (ctx, w, h) => {
          ctx.fillStyle = 'rgba(12, 22, 36, 0.92)';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = wp.col;
          ctx.lineWidth = 6;
          ctx.strokeRect(10, 10, w - 20, h - 20);
          ctx.fillStyle = wp.col;
          ctx.font = '700 28px system-ui, sans-serif';
          ctx.fillText(wp.title, 34, 58);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 54px system-ui, sans-serif';
          ctx.fillText(wp.stat, 34, 146);
          ctx.fillStyle = '#C9D8E8';
          ctx.font = '500 26px system-ui, sans-serif';
          ctx.fillText(wp.sub, 34, 218);
        });
        const arcGeo = new THREE.CylinderGeometry(HALL_R - 1.2, HALL_R - 1.2, 4.4, 14, 1, true, wp.ang - 0.14, 0.28);
        const panel = new THREE.Mesh(
          arcGeo,
          new THREE.MeshBasicMaterial({ map: pTex, side: THREE.BackSide, transparent: true, opacity: 0.94 })
        );
        panel.position.y = 7.4;
        hallGrpF.add(panel);
      });
    
      // Pedestal pusat melingkar & sorot spotlight termotivasi ke Bumi
      const earthPedestalF = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 5.4, 1.15, 36),
        new THREE.MeshStandardMaterial({ color: '#1B283C', metalness: 0.45, roughness: 0.35 })
      );
      earthPedestalF.position.y = 0.58;
      hallGrpF.add(earthPedestalF);
    
      const spotBeamLMatF = new THREE.MeshBasicMaterial({
        color: '#6ED4FF',
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const spotBeamL = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 5.2, 16.5, 24, 1, true), spotBeamLMatF);
      spotBeamL.position.set(-4.2, 12.2, 0);
      spotBeamL.rotation.z = -0.24;
      hallGrpF.add(spotBeamL);
    
      const spotBeamRMatF = new THREE.MeshBasicMaterial({
        color: '#FF964A',
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const spotBeamR = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 5.2, 16.5, 24, 1, true), spotBeamRMatF);
      spotBeamR.position.set(4.2, 12.2, 0);
      spotBeamR.rotation.z = 0.24;
      hallGrpF.add(spotBeamR);
    
      // Sumber cahaya termotivasi di dalam aula planetarium
      const lightEarthCleanF = new THREE.PointLight('#6ED2FF', 3.4, 34, 1.3);
      lightEarthCleanF.position.set(-7.5, 11.5, 4.5);
      const lightKilnHotF = new THREE.PointLight('#FF7A2E', 4.0, 34, 1.3);
      lightKilnHotF.position.set(7.5, 7.2, 4.0);
      const lightCoreF = new THREE.PointLight('#90C2F0', 2.2, 26, 1.4);
      lightCoreF.position.set(0, 14.5, 2.5);
      hallGrpF.add(lightEarthCleanF, lightKilnHotF, lightCoreF);
    
      // 3. BOLA BUMI RAKSASA DI TENGAH (0, 6.8, 0 relatif hallGrpF => world 600, 6.8, -4)
      const earthGrpF = new THREE.Group();
      earthGrpF.position.set(0, 6.8, 0);
      hallGrpF.add(earthGrpF);
    
      const earthTexF = makeCanvasTex(1024, 512, (ctx, w, h) => {
        // Samudra biru cerah
        const og = ctx.createLinearGradient(0, 0, 0, h);
        og.addColorStop(0, '#D8ECFA');
        og.addColorStop(0.11, '#2678B8');
        og.addColorStop(0.5, '#1B66A8');
        og.addColorStop(0.89, '#2474B4');
        og.addColorStop(1, '#DCEEFB');
        ctx.fillStyle = og;
        ctx.fillRect(0, 0, w, h);
    
        // Benua bergaya peta dunia
        const drawContinent = (pts, fillCol) => {
          ctx.fillStyle = fillCol;
          ctx.beginPath();
          pts.forEach(([px, py], i) => {
            if (i === 0) ctx.moveTo(px * w, py * h);
            else ctx.lineTo(px * w, py * h);
          });
          ctx.closePath();
          ctx.fill();
        };
        // Amerika Utara & Selatan
        drawContinent([[0.12, 0.16], [0.28, 0.14], [0.32, 0.28], [0.25, 0.44], [0.18, 0.40], [0.10, 0.28]], '#4D9B56');
        drawContinent([[0.24, 0.48], [0.33, 0.54], [0.36, 0.72], [0.29, 0.86], [0.24, 0.72], [0.22, 0.56]], '#489350');
        // Eropa & Afrika
        drawContinent([[0.46, 0.16], [0.58, 0.15], [0.60, 0.30], [0.47, 0.33], [0.44, 0.24]], '#579E59');
        drawContinent([[0.45, 0.36], [0.60, 0.37], [0.63, 0.56], [0.56, 0.78], [0.49, 0.74], [0.44, 0.50]], '#8FB058');
        // Asia & Kepulauan Nusantara + Australia
        drawContinent([[0.58, 0.14], [0.85, 0.18], [0.88, 0.38], [0.76, 0.48], [0.64, 0.42], [0.58, 0.28]], '#5A9E56');
        drawContinent([[0.74, 0.52], [0.86, 0.52], [0.85, 0.57], [0.73, 0.56]], '#499850');
        drawContinent([[0.77, 0.62], [0.89, 0.64], [0.90, 0.79], [0.78, 0.78]], '#B39B5A');
    
        // Aksen gurun hangat
        ctx.fillStyle = 'rgba(214, 184, 118, 0.48)';
        ctx.beginPath();
        ctx.ellipse(w * 0.52, h * 0.43, 62, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    
      const earthCloudsTexF = makeCanvasTex(1024, 512, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const r = makePrng(619);
        for (let i = 0; i < 55; i++) {
          const cx = r() * w;
          const cy = h * (0.14 + r() * 0.72);
          const cw = 36 + r() * 95;
          const ch = 10 + r() * 18;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.32 + r() * 0.36})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy, cw, ch, (r() - 0.5) * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    
      const earthMeshF = new THREE.Mesh(
        new THREE.SphereGeometry(3.85, 42, 28),
        new THREE.MeshStandardMaterial({ map: earthTexF, roughness: 0.55, metalness: 0.08 })
      );
      const earthCloudMeshF = new THREE.Mesh(
        new THREE.SphereGeometry(3.96, 36, 24),
        new THREE.MeshStandardMaterial({ map: earthCloudsTexF, transparent: true, opacity: 0.72, roughness: 0.9, depthWrite: false })
      );
      const earthAtmoMeshF = new THREE.Mesh(
        new THREE.SphereGeometry(4.18, 32, 20),
        new THREE.MeshBasicMaterial({ color: '#6AC8FF', transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false })
      );
      earthGrpF.add(earthMeshF, earthCloudMeshF, earthAtmoMeshF);
    
      // 4. CINCIN TANUR SEMEN MENYALA ORANYE MENGELILINGI BUMI + 4 CEROBONG MINI BERASAP
      const kilnRingGrpF = new THREE.Group();
      kilnRingGrpF.position.set(0, 4.9, 0);
      hallGrpF.add(kilnRingGrpF);
    
      const KILN_R = 7.6;
      const kilnSegMatL = new THREE.MeshStandardMaterial({
        color: '#5C443B',
        emissive: '#FF5E14',
        emissiveIntensity: 1.45,
        roughness: 0.5,
      });
      const kilnSegMatR = new THREE.MeshStandardMaterial({
        color: '#5C443B',
        emissive: '#FF5E14',
        emissiveIntensity: 1.45,
        roughness: 0.5,
      });
      const kilnCoreMatL = new THREE.MeshBasicMaterial({ color: '#FFAC45' });
      const kilnCoreMatR = new THREE.MeshBasicMaterial({ color: '#FFAC45' });
    
      // 28 segmen cincin tanur (belahan kiri x < 0 vs kanan x >= 0 terpisah)
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const x = Math.cos(a) * KILN_R;
        const z = Math.sin(a) * KILN_R;
        const isLeft = x < 0;
        const seg = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.78, 1.05, 2, 0.12), isLeft ? kilnSegMatL : kilnSegMatR);
        seg.position.set(x, 0, z);
        seg.rotation.y = -a + Math.PI / 2;
        const glowBand = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 1.12), isLeft ? kilnCoreMatL : kilnCoreMatR);
        glowBand.position.set(x, 0.04, z);
        glowBand.rotation.y = -a + Math.PI / 2;
        kilnRingGrpF.add(seg, glowBand);
      }
    
      // 4 cerobong mini tanur di atas cincin (2 kiri, 2 kanan) + asap mengepul
      const stackSmokesF = [];
      const chimneyAnglesF = [
        { a: Math.PI * 0.78, isLeft: true },
        { a: Math.PI * 1.24, isLeft: true },
        { a: Math.PI * 0.22, isLeft: false },
        { a: Math.PI * 1.76, isLeft: false },
      ];
      const chimMatF = new THREE.MeshStandardMaterial({ color: '#4E5661', roughness: 0.7, metalness: 0.35 });
      chimneyAnglesF.forEach((ch, idx) => {
        const cx = Math.cos(ch.a) * KILN_R;
        const cz = Math.sin(ch.a) * KILN_R;
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.8, 12), chimMatF);
        stack.position.set(cx, 1.55, cz);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 6, 12), ch.isLeft ? kilnCoreMatL : kilnCoreMatR);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(cx, 2.95, cz);
        kilnRingGrpF.add(stack, rim);
    
        for (let p = 0; p < 6; p++) {
          const smMat = new THREE.MeshStandardMaterial({
            color: ch.isLeft ? '#9EA6B0' : '#A68E7E',
            roughness: 1,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          });
          const sm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), smMat);
          kilnRingGrpF.add(sm);
          stackSmokesF.push({
            mesh: sm,
            mat: smMat,
            x0: cx,
            z0: cz,
            isLeft: ch.isLeft,
            ph: idx * 0.23 + p / 6,
          });
        }
      });
    
      // 5. KISI CO2 — 60 PARTIKEL ABU & BARA NAIK DARI CINCIN TANUR
      const co2ParticlesF = [];
      const co2GeoF = new THREE.OctahedronGeometry(0.16, 0);
      for (let i = 0; i < 60; i++) {
        const ang = (i / 60) * Math.PI * 2 + randRange(rngF, -0.08, 0.08);
        const isLeft = Math.cos(ang) < 0;
        const pm = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? '#FFA45B' : '#B8C0CA',
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
        const pMesh = new THREE.Mesh(co2GeoF, pm);
        hallGrpF.add(pMesh);
        co2ParticlesF.push({
          mesh: pMesh,
          mat: pm,
          ang,
          rad: KILN_R + randRange(rngF, -1.1, 1.2),
          ph: randRange(rngF, 0, 1),
          spd: 0.16 + randRange(rngF, 0, 0.14),
          isLeft,
        });
      }
    
      // Kartu Info Set F (aksen oranye)
      const cardF = createInfoCard(
        'JEJAK KARBON',
        ['4 miliar ton semen per tahun', '8 persen emisi CO2 global'],
        '#FF7A38'
      );
      gF.add(cardF);
    
      const _cKilnHot = new THREE.Color('#FFAC45');
      const _cKilnCool = new THREE.Color('#344A61');
      const _cStripClean = new THREE.Color('#6CE0FF');
      const _cStripBaseL = new THREE.Color('#45B8FF');
    
      function applySetF(t) {
        const active = t >= WINDOWS.F[0] - 0.15 && t <= WINDOWS.F[1] + 0.15;
        gF.visible = active;
        if (!active) return;
    
        const tf = Math.max(0, t - WINDOWS.F[0]);
        // Beat penutup (101.5–104.5): belahan kiri bersih & terang vs kanan berasap menyala
        const splitProg = smoothRange(t, 100.6, 103.6);
    
        if (t >= WINDOWS.F[0]) {
          applyEnvRig(
            SET_X.F,
            '#284060',
            '#101826',
            lerp(0.62, 0.82, splitProg),
            '#CCE4FF',
            lerp(0.85, 1.15, splitProg),
            [-14, 24, 18],
            '#090F1C'
          );
        }
    
        // Rotasi Bumi & lapis awan deterministik
        earthMeshF.rotation.y = tf * 0.22 + 1.1;
        earthCloudMeshF.rotation.y = tf * 0.29 + 0.5;
        earthAtmoMeshF.scale.setScalar(1.0 + Math.sin(t * 1.6) * 0.012);
    
        // Kiri padam & terang bersih, kanan tetap menyala panas berasap
        const flicker = 0.88 + Math.sin(t * 8.4) * 0.12;
        kilnSegMatL.emissiveIntensity = lerp(1.45 * flicker, 0.04, splitProg);
        kilnCoreMatL.color.copy(_cKilnHot).lerp(_cKilnCool, splitProg);
        kilnSegMatR.emissiveIntensity = lerp(1.45, 2.1, splitProg) * flicker;
    
        stripLeftMatF.color.copy(_cStripBaseL).lerp(_cStripClean, splitProg);
        cleanSkyGlowMatF.opacity = splitProg * 0.28;
        smogHalfMatF.opacity = splitProg * 0.24;
        spotBeamLMatF.opacity = lerp(0.14, 0.26, splitProg);
        spotBeamRMatF.opacity = lerp(0.14, 0.22, splitProg);
    
        lightEarthCleanF.intensity = lerp(3.4, 5.8, splitProg);
        lightKilnHotF.intensity = lerp(4.0, 5.2, splitProg) * flicker;
    
        // Asap 4 cerobong mini (kiri meredup bersih di beat penutup, kanan makin pekat)
        for (let i = 0; i < stackSmokesF.length; i++) {
          const sm = stackSmokesF[i];
          const u = (t * 0.34 + sm.ph) % 1;
          const fadeSide = sm.isLeft ? (1 - splitProg) : (1 + splitProg * 0.35);
          sm.mesh.visible = fadeSide > 0.02;
          if (sm.mesh.visible) {
            sm.mesh.position.set(
              sm.x0 + Math.sin(t * 1.5 + sm.ph * 6) * 0.45 * u,
              3.1 + u * 5.6,
              sm.z0 + Math.cos(t * 1.3 + sm.ph * 6) * 0.45 * u
            );
            sm.mesh.scale.setScalar(0.55 + u * 2.1);
            sm.mat.opacity = Math.sin(u * Math.PI) * 0.44 * clamp01(fadeSide);
          }
        }
    
        // Kisi partikel CO2 naik berputar dari cincin tanur
        for (let i = 0; i < co2ParticlesF.length; i++) {
          const cp = co2ParticlesF[i];
          const u = (t * cp.spd + cp.ph) % 1;
          const a = cp.ang + u * 0.45;
          const r = cp.rad + Math.sin(u * Math.PI) * 0.9;
          const sideAlpha = cp.isLeft ? (1 - splitProg * 0.92) : (0.75 + splitProg * 0.25);
          cp.mesh.visible = sideAlpha > 0.04;
          if (cp.mesh.visible) {
            cp.mesh.position.set(Math.cos(a) * r, 5.1 + u * 8.4, Math.sin(a) * r);
            cp.mesh.rotation.set(t * 1.4 + i, t * 1.1, 0);
            cp.mesh.scale.setScalar((0.6 + Math.sin(u * Math.PI) * 0.85) * (cp.isLeft ? (1 - splitProg * 0.5) : 1.0));
            cp.mat.opacity = Math.sin(u * Math.PI) * 0.78 * clamp01(sideAlpha);
          }
        }
    
        updateCardBillboard(cardF, t, SET_X.F, cardWindowAlpha(t, 90.0, 102.5, 0.45));
      }
    
      // ==========================================================================
      // PENUTUP PIPELINE — APPLY FRAME & EKSPOR BUILD SCENE
      // ==========================================================================
      // GESIT TIME WARP: set internals were authored on the old narration
      // grid (windows A 0-7.8 ... F 89.3-104.5). The new grid stretches /
      // squeezes each set window; sets receive warped old-time so every
      // internal animation, card window and physics beat stays intact.
      // The camera table (CAM_SEGMENTS) is authored in NEW time.
      const OLD_W = [[0.0, 7.8], [7.8, 40.0], [40.0, 64.7], [64.7, 71.5], [71.5, 89.3], [89.3, 104.5]];
      const NEW_W = [[0.0, 9.85], [9.85, 39.87], [39.87, 64.51], [64.51, 71.56], [71.56, 85.94], [85.94, 102.9]];
      function warpTime(tn) {
        for (let i = 0; i < 6; i++) {
          const a = NEW_W[i][0], b = NEW_W[i][1];
          if (tn >= a - 1e-9 && tn <= b + 1e-9) {
            return OLD_W[i][0] + (tn - a) * (OLD_W[i][1] - OLD_W[i][0]) / (b - a);
          }
        }
        return OLD_W[5][1];
      }

      function applyFrame(rawT) {
        const t = Math.max(0, Math.min(TOTAL, rawT));
        sampleCam(t);
        const to = warpTime(t);
        applySetA(to);
        applySetB(to);
        applySetC(to);
        applySetD(to);
        applySetE(to);
        applySetF(to);
      }
    
      applyFrame(0);
    
      return {
        group,
        recordFrame: (tt) => applyFrame(tt + TOFF),
        update: (now) => applyFrame(now % TOTAL),
      };
    }
    
    const TOFF = (() => {
      if (typeof location === 'undefined' || !location.search) return 0;
      const raw = new URLSearchParams(location.search).get('toff');
      const val = raw !== null ? parseFloat(raw) : 0;
      return Number.isFinite(val) ? val : 0;
    })();
    
    
    