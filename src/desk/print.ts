import type { PrintKind } from '../heroes/heroes.ts';

export const printOrder: readonly PrintKind[] = ['reticula', 'aquarela', 'lambe', 'anime', 'chapada', 'nanquim', 'planta'];

export const printShader = /* glsl */ `
uniform sampler2D art;
uniform vec4 frame;
uniform float ratio;
uniform float grain;
uniform vec2 slip;
uniform float clock;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
    f.y);
}

float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.29 + noise(p * 4.1 + 3.7) * 0.16;
}

float luma(vec3 c) {
  return dot(c, vec3(0.3, 0.59, 0.11));
}

vec2 units(vec2 uv) {
  return uv * vec2(ratio, 1.0) * 1200.0 / grain;
}

vec2 shift(vec2 amount) {
  return amount * grain / (vec2(ratio, 1.0) * 1200.0);
}

vec4 sheet(vec2 uv) {
  vec2 at = (uv - frame.xy) / frame.zw;
  if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return vec4(0.0);
  return textureLod(art, vec2(at.x, 1.0 - at.y), 0.0);
}

float screen(vec2 p, float pitch, float angle, float amount) {
  float s = sin(angle);
  float c = cos(angle);
  vec2 cell = mat2(c, -s, s, c) * p / pitch;
  float d = length(fract(cell) - 0.5);
  return smoothstep(-0.09, 0.09, sqrt(clamp(amount, 0.0, 1.0)) * 0.74 - d);
}

float rays(vec2 uv, vec2 center, float count, float twist) {
  vec2 d = (uv - center) * vec2(ratio, 1.0);
  return sin(atan(d.y, d.x) * count + twist);
}

float contour(vec2 uv, float reach) {
  vec2 dx = shift(vec2(reach, 0.0));
  vec2 dy = shift(vec2(0.0, reach));
  vec4 l = sheet(uv - dx);
  vec4 r = sheet(uv + dx);
  vec4 t = sheet(uv - dy);
  vec4 b = sheet(uv + dy);
  vec3 across = r.rgb * r.a - l.rgb * l.a;
  vec3 along = b.rgb * b.a - t.rgb * t.a;
  return sqrt(dot(across, across) + dot(along, along));
}

float swollen(vec2 uv, float reach) {
  float a = 0.0;
  for (int i = 0; i < 8; i++) {
    float turn = float(i) * 0.7854;
    a = max(a, sheet(uv + shift(vec2(cos(turn), sin(turn)) * reach)).a);
  }
  return a;
}

float city(vec2 uv, float base, float width, float seed) {
  float column = floor(uv.x * ratio / width);
  return step(base - hash(vec2(column, seed)) * 0.26, uv.y);
}

#if KIND == 0

vec3 plate(vec2 uv) {
  vec2 p = units(uv);
  vec2 center = vec2(0.5, 0.42) + slip * 0.01;
  float d = length((uv - center) * vec2(ratio, 1.0));
  vec3 paper = vec3(0.98, 0.93, 0.8);
  vec3 yellow = vec3(1.0, 0.8, 0.1);
  vec3 red = vec3(0.87, 0.1, 0.1);
  vec3 color = mix(paper, yellow, smoothstep(-0.05, 0.05, rays(uv, center, 11.0, 0.4)) * 0.92);
  float ring = smoothstep(0.2, 0.72, d);
  color = mix(color, red, screen(p + slip * 5.0, 15.0, 0.3, ring * 1.35));
  return color * (0.95 + 0.05 * noise(p * 0.4));
}

vec4 figure(vec2 uv) {
  vec2 p = units(uv);
  vec4 key = sheet(uv);
  vec4 c = sheet(uv + shift(vec2(4.5, -2.0) + slip * vec2(8.0, 4.0)));
  vec4 m = sheet(uv + shift(vec2(-4.0, 2.5) - slip * vec2(7.0, 4.0)));
  vec4 y = sheet(uv + shift(vec2(1.0, 4.5) + slip * vec2(-4.0, 7.0)));
  float cyan = (1.0 - pow(c.r, 0.8)) * c.a;
  float magenta = (1.0 - pow(m.g, 0.8)) * m.a;
  float yellow = (1.0 - pow(y.b, 0.8)) * y.a;
  float blueness = smoothstep(0.02, 0.3, key.b - key.r);
  magenta *= 1.0 - 0.4 * blueness;
  yellow *= 1.0 - 0.85 * blueness;
  float black = smoothstep(0.7, 1.0, 1.0 - max(key.r, max(key.g, key.b))) * key.a;
  cyan = mix(cyan, screen(p, 8.5, 0.26, cyan), 0.72);
  magenta = mix(magenta, screen(p, 8.5, 1.31, magenta), 0.6);
  yellow = mix(yellow, screen(p, 8.5, 0.0, yellow), 0.5);
  vec3 color = vec3(1.0, 0.97, 0.89);
  color *= mix(vec3(1.0), vec3(0.05, 0.56, 0.86), cyan);
  color *= mix(vec3(1.0), vec3(0.93, 0.1, 0.32), magenta);
  color *= mix(vec3(1.0), vec3(1.0, 0.88, 0.1), yellow);
  color *= 1.0 - 0.9 * black;
  float alpha = max(key.a, max(c.a, max(m.a, y.a)));
  return vec4(color, smoothstep(0.35, 0.65, alpha));
}

#elif KIND == 1

vec3 plate(vec2 uv) {
  vec2 p = units(uv) / 1200.0 * grain;
  vec2 warp = vec2(fbm(p * 3.0), fbm(p * 3.0 + 9.0)) - 0.5 + slip * 0.05;
  float pink = smoothstep(0.32, 0.72, fbm(p * 2.3 + warp * 1.8));
  float teal = smoothstep(0.42, 0.74, fbm(p * 2.0 + warp * 2.2 + 20.0));
  float lilac = smoothstep(0.36, 0.78, fbm(p * 2.6 - warp * 1.7 + 40.0));
  vec3 color = vec3(0.985, 0.955, 0.965);
  color *= mix(vec3(1.0), vec3(1.0, 0.5, 0.72), pink);
  color *= mix(vec3(1.0), vec3(0.36, 0.84, 0.86), teal * 0.85);
  color *= mix(vec3(1.0), vec3(0.66, 0.58, 0.95), lilac * 0.6);
  float shore = fbm(p * 2.3 + warp * 1.8);
  float tide = fbm(p * 2.0 + warp * 2.2 + 20.0);
  color *= mix(vec3(1.0), vec3(0.93, 0.3, 0.55), smoothstep(0.022, 0.0, abs(shore - 0.52)) * 0.5 + smoothstep(0.52, 0.53, shore) * 0.22);
  color *= mix(vec3(1.0), vec3(0.12, 0.62, 0.7), smoothstep(0.018, 0.0, abs(tide - 0.58)) * 0.55 + smoothstep(0.58, 0.588, tide) * 0.28);
  float run = noise(vec2(uv.x * ratio * 46.0, 1.0));
  float reach = smoothstep(0.62, 1.0, run);
  color *= mix(vec3(1.0), vec3(0.98, 0.42, 0.68), reach * smoothstep(1.0, 0.2, uv.y) * 0.5);
  return color * (0.95 + 0.06 * fbm(units(uv) * 0.16));
}

vec4 figure(vec2 uv) {
  vec2 p = units(uv);
  vec2 wobble = vec2(noise(p * 0.014), noise(p * 0.014 + 31.0)) - 0.5;
  vec4 ink = sheet(uv + shift(wobble * 17.0));
  vec4 soft = (sheet(uv + shift(wobble * 24.0 + vec2(9.0, 0.0))) + sheet(uv + shift(wobble * 24.0 - vec2(9.0, 0.0)))
    + sheet(uv + shift(wobble * 24.0 + vec2(0.0, 9.0))) + sheet(uv + shift(wobble * 24.0 - vec2(0.0, 9.0)))) * 0.25;
  vec3 tone = mix(ink.rgb, soft.rgb / max(soft.a, 0.001), 0.35 * step(0.2, soft.a));
  float dark = 1.0 - luma(tone);
  float pool = fbm(p * 0.012 + 5.0);
  vec3 wash = mix(vec3(1.0, 0.96, 0.98), tone, 0.92);
  vec3 indigo = mix(vec3(0.17, 0.08, 0.34), vec3(0.03, 0.2, 0.36), smoothstep(0.2, 0.75, pool));
  indigo = mix(indigo, vec3(0.5, 0.2, 0.56), smoothstep(0.45, 0.85, fbm(p * 0.007 + 60.0)) * 0.7);
  wash = mix(wash, indigo, smoothstep(0.62, 0.9, dark));
  float border = (1.0 - smoothstep(0.55, 1.0, soft.a)) * ink.a;
  wash *= mix(vec3(1.0), vec3(0.72, 0.3, 0.62), border * 0.6);
  wash *= 0.94 + 0.1 * fbm(p * 0.14);
  float alpha = smoothstep(0.3, 0.7, ink.a);

  float lane = noise(vec2(p.x * 0.085 + slip.x * 0.3, 3.0));
  float fall = smoothstep(0.5, 0.95, lane) * 170.0;
  vec4 drip = vec4(0.0);
  for (int i = 1; i <= 7; i++) {
    float drop = float(i) / 7.0;
    vec4 above = sheet(uv - shift(vec2(-slip.x * 26.0 * drop, fall * drop)));
    float weight = above.a * (1.0 - drop * 0.6);
    if (weight > drip.a) drip = vec4(above.rgb, weight);
  }
  vec3 dripColor = mix(drip.rgb, vec3(0.86, 0.26, 0.56), 0.55) * (0.9 + 0.2 * lane);
  float dripAlpha = drip.a * smoothstep(6.0, 40.0, fall) * 0.7;
  vec3 color = mix(dripColor, wash, alpha);
  return vec4(color, max(alpha, dripAlpha));
}

#elif KIND == 2

vec3 plate(vec2 uv) {
  vec2 p = units(uv);
  vec2 q = uv * vec2(ratio, 1.0);
  vec2 brick = vec2(q.x * 9.0, q.y * 22.0);
  brick.x += 0.5 * mod(floor(brick.y), 2.0);
  vec2 inside = abs(fract(brick) - 0.5);
  float mortar = smoothstep(0.455, 0.485, inside.x) + smoothstep(0.41, 0.45, inside.y);
  vec3 color = mix(vec3(0.2, 0.13, 0.2), vec3(0.29, 0.17, 0.23), hash(floor(brick)));
  color = mix(color, vec3(0.12, 0.085, 0.13), min(mortar, 1.0));
  color *= 0.75 + 0.5 * fbm(p * 0.05);
  float sheetNoise = fbm(q * 5.0) * 0.1 + fbm(q * 28.0) * 0.022;
  vec2 border = abs(uv - vec2(0.5, 0.45)) - vec2(0.39, 0.4) + sheetNoise;
  float poster = 1.0 - smoothstep(0.0, 0.004, max(border.x, border.y));
  float lip = poster * smoothstep(-0.016, -0.006, max(border.x, border.y));
  float fold = fbm(q * vec2(3.0, 7.0) + 11.0);
  float crease = smoothstep(0.03, 0.0, abs(fold - 0.5));
  vec3 paper = vec3(0.93, 0.87, 0.74) * (0.9 + 0.2 * fold) * (1.0 - 0.14 * crease);
  paper = mix(paper, vec3(0.98, 0.95, 0.88), lip);
  color = mix(color, paper, poster);
  vec2 aim = vec2(0.52, 0.36) + slip * vec2(-0.03, -0.02);
  float d = length((uv - aim) * vec2(ratio, 1.0));
  float mist = smoothstep(0.42, 0.1, d) * 1.25;
  color = mix(color, vec3(0.86, 0.06, 0.16), step(hash(floor(p * 0.62)), mist * mist) * 0.94);
  float ring = smoothstep(0.075, 0.0, abs(d - 0.4 - 0.02 * fbm(q * 4.0)));
  color = mix(color, vec3(0.05, 0.62, 0.86), step(hash(floor(p * 0.62) + 5.0), ring * ring) * 0.95);
  float lane = floor(q.x * 64.0);
  float run = hash(vec2(lane, 8.0));
  float thin = smoothstep(0.42, 0.24, abs(fract(q.x * 64.0) - 0.5));
  float drop = 0.5 + run * 0.36;
  color = mix(color, vec3(0.86, 0.06, 0.16), step(0.8, run) * thin * step(0.4, uv.y) * step(uv.y, drop) * step(abs(uv.x - aim.x), 0.3) * 0.92);
  return color;
}

vec4 figure(vec2 uv) {
  vec2 p = units(uv);
  float speck = hash(floor(p * 0.8));
  float fleck = noise(p * 0.5);
  vec4 key = sheet(uv);
  vec4 red = sheet(uv + shift(vec2(9.0, -5.0) + slip * vec2(20.0, 10.0)));
  vec4 blue = sheet(uv + shift(vec2(-10.0, 5.0) - slip * vec2(18.0, 9.0)));
  float light = luma(key.rgb);
  float chroma = max(key.r, max(key.g, key.b)) - min(key.r, min(key.g, key.b));
  float tone = smoothstep(0.02, 0.4, light) + (fleck - 0.5) * 0.3;
  vec3 color = mix(vec3(0.05, 0.045, 0.08), vec3(0.13, 0.2, 0.42), step(0.42, tone));
  color = mix(color, vec3(0.93, 0.95, 0.97), step(0.55, light + (speck - 0.5) * 0.35));
  color = mix(color, vec3(0.95, 0.09, 0.18), step(0.4, chroma + (speck - 0.5) * 0.25) * step(key.b + 0.12, key.r));
  color = mix(color, vec3(0.1, 0.66, 0.9), step(0.4, chroma + (speck - 0.5) * 0.3) * step(key.r + 0.2, key.b));
  float body = step(0.5, key.a);
  float mist = swollen(uv, 15.0) * 0.45 + swollen(uv, 30.0) * 0.16;
  float spray = step(speck, mist) * step(0.01, mist) * (1.0 - body);
  vec3 halo = vec3(0.98, 0.96, 0.9);
  float redEdge = step(0.5, red.a) * (1.0 - body);
  float blueEdge = step(0.5, blue.a) * (1.0 - body);
  vec3 outer = mix(halo, vec3(0.05, 0.62, 0.86), blueEdge);
  outer = mix(outer, vec3(0.93, 0.08, 0.2), redEdge);
  return vec4(mix(outer, color, body), max(body, max(spray, max(redEdge, blueEdge))));
}

#elif KIND == 3

vec3 plate(vec2 uv) {
  vec2 p = units(uv);
  vec2 center = vec2(0.5, 0.4) - slip * 0.03;
  vec2 d = (uv - center) * vec2(ratio, 1.0);
  float far = length(d);
  vec3 color = mix(vec3(0.55, 0.9, 1.0), vec3(0.06, 0.55, 0.93), smoothstep(0.05, 0.75, far));
  float cloud = fbm(uv * vec2(ratio, 1.0) * vec2(4.0, 6.0) + 2.0) - uv.y * 0.35;
  color = mix(color, vec3(1.0), smoothstep(0.3, 0.31, cloud) * 0.85);
  color = mix(color, vec3(0.8, 0.93, 1.0), smoothstep(0.37, 0.38, cloud) * 0.8);
  float turn = atan(d.y, d.x) * 46.0;
  float streak = noise(vec2(turn, 1.0)) * noise(vec2(turn * 0.37, 4.0));
  float line = step(0.42, streak) * smoothstep(0.26 + 0.2 * noise(vec2(turn, 9.0)), 0.62, far);
  color = mix(color, vec3(0.02, 0.09, 0.24), step(0.15, line));
  color = mix(color, vec3(1.0), screen(p, 11.0, 0.78, smoothstep(0.55, 1.0, uv.y) * 0.5) * 0.7);
  return color;
}

vec4 figure(vec2 uv) {
  vec4 key = sheet(uv);
  vec4 lit = sheet(uv + shift(vec2(5.0, -4.0) + slip * vec2(16.0, 8.0)));
  float light = luma(key.rgb);
  float peak = max(key.r, max(key.g, key.b));
  vec3 hue = key.rgb / max(peak, 0.04);
  float level = peak > 0.72 ? 1.0 : (peak > 0.4 ? 0.74 : (peak > 0.17 ? 0.44 : 0.16));
  float shade = step(luma(lit.rgb) + 0.07, light) * 0.16 + (1.0 - step(0.5, lit.a)) * 0.2;
  vec3 color = mix(vec3(luma(hue)), hue, 1.18) * (level - shade * level);
  color = mix(color, color + vec3(0.02, 0.05, 0.14), 1.0 - level);
  float line = smoothstep(0.3, 0.62, contour(uv, 1.6));
  float rim = smoothstep(0.35, 0.65, swollen(uv, 4.5));
  color = mix(color, vec3(0.03, 0.05, 0.13), line * 0.9);
  float body = smoothstep(0.4, 0.6, key.a);
  color = mix(vec3(0.03, 0.05, 0.13), clamp(color, 0.0, 1.0), body);
  float gloss = smoothstep(0.86, 0.9, light) * body;
  return vec4(mix(color, vec3(1.0), gloss), max(rim, body));
}

#elif KIND == 4

vec3 plate(vec2 uv) {
  vec2 center = vec2(0.5, 0.46) + slip * 0.015;
  float d = length((uv - center) * vec2(ratio, 1.0));
  float ring = floor(d * 8.5 + 0.35);
  vec3 a = vec3(1.0, 0.77, 0.1);
  vec3 b = vec3(0.98, 0.45, 0.07);
  vec3 color = mod(ring, 2.0) < 1.0 ? a : b;
  color = ring < 1.0 ? vec3(0.5, 0.86, 0.94) : color;
  float seam = abs(fract(d * 8.5 + 0.35) - 0.5);
  color = mix(color, vec3(0.16, 0.06, 0.03), smoothstep(0.475, 0.49, seam));
  return color * (0.975 + 0.05 * noise(units(uv) * 0.5));
}

vec3 paint(vec3 c) {
  float light = luma(c);
  float peak = max(c.r, max(c.g, c.b));
  if (peak < 0.24) return vec3(0.1, 0.05, 0.06);
  if (light > 0.72) return vec3(1.0, 0.99, 0.94);
  if (c.b > c.r) return light > 0.26 ? vec3(0.16, 0.48, 0.93) : vec3(0.08, 0.28, 0.72);
  if (c.r - c.b < 0.16) return vec3(0.7, 0.66, 0.68);
  return c.r > 0.66 ? vec3(0.96, 0.16, 0.13) : vec3(0.72, 0.07, 0.12);
}

vec4 figure(vec2 uv) {
  vec4 key = sheet(uv);
  vec2 off = shift(vec2(4.0, 3.0) + slip * vec2(17.0, 11.0));
  vec4 fill = sheet(uv + off);
  float line = smoothstep(0.22, 0.34, (1.0 - max(key.r, max(key.g, key.b))) - 0.45) * key.a;
  float outline = smoothstep(0.35, 0.6, swollen(uv, 8.0)) * (1.0 - smoothstep(0.4, 0.6, key.a));
  float ink = max(line, outline);
  vec3 color = fill.a > 0.5 ? paint(fill.rgb) : vec3(1.0, 0.98, 0.9);
  float alpha = max(max(smoothstep(0.4, 0.6, key.a), outline), smoothstep(0.4, 0.6, fill.a));
  return vec4(mix(color, vec3(0.1, 0.045, 0.05), ink), alpha);
}

#elif KIND == 5

float rain(vec2 p, float scale, float speed) {
  vec2 q = vec2(p.x + p.y * 0.17, p.y) / scale;
  float lane = floor(q.x);
  float rush = q.y * 0.052 - clock * speed * (0.7 + 0.6 * hash(vec2(lane, 2.0))) + hash(vec2(lane, 5.0)) * 9.0;
  float drop = hash(vec2(lane, floor(rush)));
  float thin = smoothstep(0.13, 0.04, abs(fract(q.x) - 0.5));
  return thin * step(0.8, drop) * smoothstep(0.0, 0.25, fract(rush)) * smoothstep(0.75, 0.4, fract(rush));
}

vec3 plate(vec2 uv) {
  vec2 p = units(uv);
  vec2 lamp = vec2(0.6, 0.22) + slip * vec2(0.12, 0.06);
  float d = length((uv - lamp) * vec2(ratio, 1.0));
  float glow = smoothstep(0.62, 0.02, d);
  float brush = fbm(vec2(p.x * 0.012, p.y * 0.055)) - 0.5;
  float level = clamp(glow * 1.15 + 0.12 + brush * 0.45, 0.0, 1.0);
  float stroke = smoothstep(0.32, 0.42, abs(fract((p.x * 0.6 + p.y) / 11.0 + noise(p * 0.03) * 0.8) - 0.5) + level * 0.55 - 0.18);
  vec3 color = mix(vec3(0.075), vec3(0.93, 0.925, 0.9), stroke);
  float far = city(uv, 0.62, 0.07, 3.0);
  color = mix(color, vec3(0.42, 0.42, 0.41) * (0.8 + 0.4 * stroke), far);
  float near = city(uv, 0.82, 0.12, 8.0);
  vec2 cell = vec2(uv.x * ratio / 0.024, uv.y / 0.026);
  vec2 pane = abs(fract(cell) - 0.5);
  float window = step(pane.x, 0.24) * step(pane.y, 0.3) * step(0.74, hash(floor(cell)));
  color = mix(color, mix(vec3(0.06), vec3(0.93, 0.92, 0.88), window), near);
  color = mix(color, vec3(0.97), rain(p, 9.0, 1.5) * 0.9);
  return color;
}

vec4 figure(vec2 uv) {
  vec2 p = units(uv);
  vec4 key = sheet(uv);
  vec4 lit = sheet(uv + shift(vec2(-7.0, -5.0) + slip * vec2(-14.0, -8.0)));
  float light = pow(luma(key.rgb), 0.62) + (noise(p * 0.12) - 0.5) * 0.09;
  light += max(0.0, slip.x * 0.12);
  float hatch = abs(fract((p.x + p.y * 0.72) / 6.5) - 0.5) * 2.0;
  float cross = abs(fract((p.x - p.y * 0.8) / 6.5) - 0.5) * 2.0;
  float white = smoothstep(0.0, 0.16, light - 0.5);
  white = max(white, step(0.24, light) * smoothstep(0.42, 0.6, hatch * (0.45 + light * 1.5)));
  white = max(white, step(0.34, light) * smoothstep(0.42, 0.6, cross * (0.35 + light * 1.5)));
  float body = smoothstep(0.4, 0.6, key.a);
  float rim = body * (1.0 - smoothstep(0.3, 0.7, lit.a));
  white = max(white, rim);
  float halo = smoothstep(0.35, 0.65, swollen(uv, 5.0)) * (1.0 - body);
  vec3 color = mix(vec3(0.045), vec3(0.95, 0.945, 0.92), max(white, halo));
  color = mix(color, vec3(0.97), rain(p + 40.0, 15.0, 1.9) * 0.8 * body);
  return vec4(color, max(body, halo));
}

#else

float rule(float v, float pitch, float weight) {
  return 1.0 - smoothstep(weight, weight + 0.9, abs(fract(v / pitch + 0.5) - 0.5) * pitch);
}

float sweep(vec2 uv) {
  float at = fract(clock * 0.07) * 1.5 - 0.25 + slip.y * 0.12;
  return smoothstep(0.16, 0.0, abs(uv.y - at));
}

vec3 plate(vec2 uv) {
  vec2 p = units(uv);
  vec3 color = mix(vec3(0.035, 0.16, 0.42), vec3(0.06, 0.24, 0.58), fbm(p * 0.006) + 0.15);
  float lines = max(rule(p.x, 24.0, 0.25), rule(p.y, 24.0, 0.25)) * 0.14 + max(rule(p.x, 120.0, 0.7), rule(p.y, 120.0, 0.7)) * 0.3;
  vec2 d = (uv - vec2(0.5, 0.42)) * vec2(ratio, 1.0) * 1200.0 / grain;
  float r = length(d);
  float arcs = (1.0 - smoothstep(0.8, 2.0, abs(r - 330.0 / grain))) + (1.0 - smoothstep(0.8, 2.0, abs(r - 410.0 / grain))) * step(0.3, fract(atan(d.y, d.x) * 7.0));
  float axis = (1.0 - smoothstep(0.6, 1.6, min(abs(d.x), abs(d.y)))) * step(0.35, fract((abs(d.x) + abs(d.y)) / 46.0));
  color += vec3(0.62, 0.82, 1.0) * (lines + min(arcs + axis, 1.0) * 0.5);
  color += vec3(0.1, 0.24, 0.4) * sweep(uv);
  return color * (0.95 + 0.1 * noise(p * 0.5));
}

vec4 figure(vec2 uv) {
  vec2 p = units(uv);
  vec4 key = sheet(uv);
  float body = smoothstep(0.4, 0.6, key.a);
  float fine = smoothstep(0.055, 0.3, contour(uv, 1.6));
  float bold = smoothstep(0.35, 0.65, swollen(uv, 3.6)) * (1.0 - body);
  float hot = smoothstep(0.12, 0.4, key.r - max(key.g, key.b * 0.72)) * body;
  float light = luma(key.rgb);
  float hatch = smoothstep(0.55, 0.8, abs(fract((p.x + p.y) / 9.0) - 0.5) * 2.0);
  float band = sweep(uv);
  vec3 color = mix(vec3(0.05, 0.22, 0.58), vec3(0.2, 0.55, 0.95), light * 2.2);
  color += vec3(0.25, 0.5, 0.85) * hatch * 0.3 * smoothstep(0.05, 0.2, light);
  color = mix(color, vec3(1.0, 0.27, 0.16), hot * (0.62 + 0.38 * hatch));
  vec3 line = mix(vec3(0.88, 0.96, 1.0), vec3(1.0, 0.82, 0.74), hot);
  color = mix(color, line, max(fine * 0.9, bold));
  color += vec3(0.2, 0.42, 0.6) * band * (0.35 + fine);
  return vec4(color, max(body, bold));
}

#endif
`;
