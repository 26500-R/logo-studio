// Shader studies adapted from op7418/logo-generator-skill (MIT, bf4e9ac).
(() => {
  "use strict";
  const vertex = "attribute vec2 xy; void main() {gl_Position = vec4(xy,0.0,1.0);}";
  const common = `
    precision highp float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec2 u_mouse;

    vec2 project(vec2 uv) {
      return (2.0 * uv - 1.0) * u_resolution / u_resolution.y;
    }

    float grain(vec2 pos) {
      return fract(sin(dot(pos, vec2(12.9898, 78.233))) * 43758.5453);
    }
  `;
  const shaders = {
    led: `
      void main() {
        vec2 p = gl_FragCoord.xy / u_resolution.y;
        vec2 mouse = u_mouse * u_resolution / u_resolution.y;

        float gridSize = min(90.0, u_resolution.y / 5.0);
        vec2 gridUv = p * gridSize;
        vec2 cellId = floor(gridUv);
        vec2 cellUv = fract(gridUv);
        vec2 cellCenterNorm = (cellId + 0.5) / gridSize;

        float wave1 = sin(cellCenterNorm.x * 4.0 + u_time * 0.8) * cos(cellCenterNorm.y * 3.0 + u_time * 0.5);
        float wave2 = sin(cellCenterNorm.x * 6.0 - cellCenterNorm.y * 5.0 - u_time * 0.4);
        float illumination = smoothstep(-1.0, 1.0, wave1 + wave2);

        float mouseDist = length(cellCenterNorm - mouse);
        float spotlight = (1.0 - smoothstep(0.0, 0.5, mouseDist)) * 0.6;
        float totalGlow = clamp(illumination * 0.4 + spotlight, 0.0, 1.0);

        float distToCenter = length(cellUv - vec2(0.5));
        float dotRadius = 0.05 + totalGlow * 0.15;
        float dotShape = 1.0 - smoothstep(dotRadius, dotRadius + 0.05, distToCenter);

        vec3 finalColor = mix(vec3(0.02, 0.03, 0.05), vec3(0.15, 0.4, 0.8), totalGlow) * dotShape;
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
    fluid: `
      float noise(vec2 st) {
        vec2 i = floor(st), f = fract(st);
        float a = grain(i), b = grain(i + vec2(1.0, 0.0));
        float c = grain(i + vec2(0.0, 1.0)), d = grain(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
      }
      float fbm(vec2 st) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
        for (int i = 0; i < 4; ++i) {
          v += a * noise(st);
          st = rot * st * 2.0 + vec2(100.0);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 st = gl_FragCoord.xy / u_resolution.y;
        vec2 mouse = u_mouse * u_resolution / u_resolution.y;

        vec2 dir = st - mouse;
        float dist = length(dir);
        vec2 push = (dir / (dist + 0.01)) * exp(-dist * 5.0) * 0.15;

        vec2 q = vec2(fbm(st + push + 0.03 * u_time), fbm(st + vec2(1.0) + push + 0.03 * u_time));
        vec2 r = vec2(fbm(st + 1.5 * q + vec2(1.7, 9.2) + 0.08 * u_time), fbm(st + 1.5 * q + vec2(8.3, 2.8) + 0.06 * u_time));
        float f = fbm(st + 2.5 * r);

        vec3 color = mix(vec3(0.02, 0.03, 0.07), vec3(0.09, 0.11, 0.31), f);
        color = mix(color, vec3(0.09, 0.22, 0.50), clamp(length(q) * 1.5, 0.0, 1.0));
        float shimmer = smoothstep(0.4, 0.5, f) * (1.0 - smoothstep(0.5, 0.6, f));
        color += shimmer * vec3(1.0, 0.9, 0.8) * 0.19;

        float vignette = length(gl_FragCoord.xy / u_resolution.xy - 0.5);
        color *= 1.0 - smoothstep(0.1, 0.8, vignette);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
    fabric: `
      void main() {
        vec2 p = project(gl_FragCoord.xy / u_resolution);

        float waveX = sin(p.x * 4.0 + u_time * 1.2) * 0.25;
        float waveY = cos(p.y * 3.5 + u_time * 0.9) * 0.25;
        float crossWave = sin(p.x * 2.0 + p.y * 2.0 + u_time * 0.8) * 0.15;
        p.x += waveX * cos(u_time * 0.5) + crossWave;
        p.y += waveY * sin(u_time * 0.4) + crossWave;

        vec2 mouse = project(u_mouse);
        float mouseDist = length(p - mouse);
        p += sin(mouseDist * 10.0 - u_time * 4.0) * exp(-mouseDist * 2.0) * 0.1;

        float intensity = length(p);
        float wavePattern = sin(p.x * 8.0 + u_time) * cos(p.y * 6.0 + u_time * 0.8);
        vec3 col = vec3(0.08, 0.09, 0.1) * (wavePattern * 0.5 + 0.5);
        col += vec3(0.05, 0.06, 0.08) * (sin(intensity * 10.0 + u_time) * 0.5 + 0.5);

        float noise = grain(gl_FragCoord.xy);
        if (noise > 0.96) col += vec3(0.6, 0.65, 0.7) * 0.22;
        col += vec3(0.7, 0.8, 1.0) * exp(-length(p - vec2(1.2, 0.8)) * 1.2) * 0.08;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    corner: `
      void main() {
        vec2 p = project(gl_FragCoord.xy / u_resolution);

        vec2 corner1 = vec2(-1.2, 0.9);
        float dist1 = length(p - corner1);
        float ripple1 = sin(dist1 * 5.0 - u_time * 2.5) * exp(-dist1 * 0.6);

        vec2 corner2 = vec2(1.1, -0.8);
        float dist2 = length(p - corner2);
        float ripple2 = sin(dist2 * 6.0 - u_time * 2.0) * exp(-dist2 * 0.7);
        p += (ripple1 + ripple2) * 0.12;

        vec2 mouse = project(u_mouse);
        float mouseDist = length(p - mouse);
        p += sin(mouseDist * 8.0 - u_time * 3.0) * exp(-mouseDist * 2.0) * 0.06;

        float intensity = length(p);
        vec3 baseCol = vec3(0.16, 0.18, 0.23);
        vec3 col = baseCol + vec3(0.03, 0.04, 0.05) * sin(intensity * 8.0 + u_time);

        float noise = grain(gl_FragCoord.xy);
        if (noise > 0.95) col += vec3(0.05, 0.06, 0.07);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    dispersion: `
      vec3 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        vec2 p = project(gl_FragCoord.xy / u_resolution);

        vec2 mouse = project(u_mouse);
        float mouseDist = length(p - mouse);
        float mouseRipple = sin(mouseDist * 15.0 - u_time * 4.0) * exp(-mouseDist * 3.0);
        p += mouseRipple * 0.08;

        vec2 p0 = p;
        for(float i = 1.0; i < 4.0; i++) {
          p.x += 0.1 / i * sin(i * 3.0 * p.y + u_time * 0.4) + 0.05;
          p.y += 0.1 / i * cos(i * 2.0 * p.x + u_time * 0.3) - 0.05;
        }

        float r = length(p);
        float angle = atan(p.y, p.x);

        vec3 a = vec3(0.12, 0.12, 0.13);
        vec3 b = vec3(0.03, 0.04, 0.05);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.1, 0.2, 0.4);

        vec3 col = palette(r * 1.5 + p0.x * 0.5 + u_time * 0.1, a, b, c, d);

        float dispersion = sin(r * 25.0 - u_time * 1.5 + angle * 2.0) * 0.5 + 0.5;
        col += vec3(dispersion * 0.015, dispersion * 0.01, dispersion * 0.02);

        float highlight = pow(sin(p.x * 4.0 + p.y * 3.0 + u_time) * 0.5 + 0.5, 8.0);
        col += highlight * 0.04;

        vec3 neutralBase = vec3(0.08, 0.08, 0.09);
        col = mix(neutralBase, col, 0.3);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    spiral: `
      void main() {
        vec2 p = project(gl_FragCoord.xy / u_resolution);

        float centerDist = length(p);
        float angle = atan(p.y, p.x);
        float spiral = sin(centerDist * 5.0 - angle * 4.0 - u_time * 2.0);
        float rotationAmount = spiral * 0.2 * (1.0 - centerDist * 0.5);
        float cosR = cos(rotationAmount), sinR = sin(rotationAmount);
        p = vec2(p.x * cosR - p.y * sinR, p.x * sinR + p.y * cosR);

        float outerSpiral = sin(centerDist * 3.0 + angle * 2.0 + u_time * 1.5);
        p += vec2(-p.y, p.x) * outerSpiral * 0.1 * centerDist;

        vec2 mouse = project(u_mouse);
        float mouseDist = length(p - mouse);
        p += (p - mouse) / max(mouseDist, 0.001) * sin(mouseDist * 10.0 - u_time * 4.0) * exp(-mouseDist * 2.0) * 0.08;

        float intensity = length(p);
        vec3 baseCol = vec3(0.91, 0.92, 0.93);
        vec3 col = baseCol - vec3(0.04, 0.05, 0.06) * sin(intensity * 12.0 + u_time);
        col += vec3(0.7, 0.6, 0.8) * sin(angle * 3.0 + u_time) * 0.04;
        col += vec3(0.6, 0.7, 0.9) * sin(angle * 2.0 - u_time * 0.8) * 0.03;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  };

  // Use a fresh, CSS-sized canvas per effect. The caller owns the fallback.
  window.logoMotion = function logoMotion(canvas, name) {
    if (!canvas || !window.matchMedia || !window.requestAnimationFrame ||
        !Object.prototype.hasOwnProperty.call(shaders, name)) return null;
    let gl;
    try {
      gl = canvas.getContext("webgl", { antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    } catch { return null; }
    if (!gl) return null;

    const program = gl.createProgram();
    const buffer = gl.createBuffer();
    function release() {
      if (gl.isContextLost()) return;
      gl.useProgram(null);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }

    function attach(type, source) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      const ok = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
      if (ok) gl.attachShader(program, shader);
      gl.deleteShader(shader); // Attached shaders live until the program is deleted.
      return ok;
    }
    if (!program || !buffer || !attach(gl.VERTEX_SHADER, vertex) ||
        !attach(gl.FRAGMENT_SHADER, common + shaders[name])) {
      release();
      return null;
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      release();
      return null;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const xy = gl.getAttribLocation(program, "xy");
    gl.enableVertexAttribArray(xy);
    gl.vertexAttribPointer(xy, 2, gl.FLOAT, false, 0, 0);
    const resolution = gl.getUniformLocation(program, "u_resolution");
    const time = gl.getUniformLocation(program, "u_time");
    const mouse = gl.getUniformLocation(program, "u_mouse");

    const area = canvas.parentElement || canvas;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let x = 0.5, y = 0.5, elapsed = 0, previous = 0, frame = 0, stopped = false;
    const budget = name === "fluid" ? 450000 : 1000000;
    function pointer(event) {
      if (reduced.matches) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        x = (event.clientX - rect.left) / rect.width;
        y = (rect.bottom - event.clientY) / rect.height;
      }
    }
    function draw(now) {
      if (stopped || document.hidden || gl.isContextLost()) return;
      if (!previous || now - previous >= 1000 / 30 - 1) {
        if (previous) elapsed += Math.min(100, now - previous);
        previous = now;
        gl.uniform1f(time, elapsed / 1000);
        gl.uniform2f(mouse, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      if (stopped || document.hidden || gl.isContextLost()) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (w*h)), 4096 / Math.max(w,h));
      const width = Math.max(1, Math.round(w * scale));
      const height = Math.max(1, Math.round(h * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      previous = 0;
      draw(performance.now());
    }

    const observer = window.ResizeObserver ? new ResizeObserver(refresh) : null;
    function cleanup() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", refresh);
      reduced.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      area.removeEventListener("pointermove", pointer);
      canvas.removeEventListener("webglcontextlost", cleanup);
      release();
    }
    observer?.observe(canvas);
    if (!observer) window.addEventListener("resize", refresh);
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    area.addEventListener("pointermove", pointer, {passive:true});
    canvas.addEventListener("webglcontextlost", cleanup);
    refresh();
    return cleanup;
  };
})();
