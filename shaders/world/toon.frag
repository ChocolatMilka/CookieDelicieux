#version 450
// toon.frag — la gouache : des aplats en deux tons, et tout le détail (colombages,
// fenêtres, tuiles, pierres, vagues) dessiné d'après les coordonnées de la face.
//
// `dr.user.x` vaut 1 pour le monde renversé sous l'eau.
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "common.glsl"

layout(set = 1, binding = 0) uniform sampler2DArray tex;

layout(location = 0) in vec3 vWorld;
layout(location = 1) in vec3 vNormal;
layout(location = 2) in vec2 vUv;
layout(location = 3) in vec4 vColor;
layout(location = 4) flat in uint vWord;

layout(location = 0) out vec4 outColor;

// 1 à l'intérieur d'un rectangle centré, adouci d'un pixel.
float rect(vec2 p, vec2 half_, float px) {
    vec2 d = abs(p) - half_;
    return 1.0 - smoothstep(-px, px, max(d.x, d.y));
}
// 1 sur un trait de demi-largeur `w` à la distance `d`.
float stroke(float d, float w, float px) { return 1.0 - smoothstep(w - px * 0.5, w + px, abs(d)); }

// La flaque de lumière du biscuit sur l'eau, posée entre lui et nous : 1 est son bord.
// Un vrai reflet tomberait hors du cadre ; un peintre le ramène dedans, nous aussi.
float cookiePool(vec2 p, float wob) {
    vec2 to = fr.eye.xz - COOKIE_POS.xz;
    vec2 dir = to / max(length(to), 0.001);
    vec2 q = p - COOKIE_POS.xz - dir * 22.5;
    vec2 k = vec2(dot(q, vec2(-dir.y, dir.x)) + wob * 0.9, dot(q, dir));
    return length(k / vec2(7.2, 5.6));
}

vec3 sea(vec3 w, float dist) {
    float t = TIME;
    vec2 p = w.xz;
    float swell = fbm(vec2(p.x * 0.16 + t * 0.05, p.y * 0.55 - t * 0.16));
    float wob = noise(vec2(p.x * 0.5 - t * 0.3, p.y * 2.6 + t * 0.8)) * 2.0 - 1.0;
    float px = clamp(dist * 0.012, 0.01, 0.35);

    vec3 c = mix(SEA_DEEP, SEA_LIT, 0.28 + 0.30 * smoothstep(15.0, 90.0, dist));
    // Coups de pinceau : longues touches claires, puis sombres.
    float a = fbm(vec2(p.x * 0.30 + swell * 2.0 + t * 0.10, p.y * 1.7 - t * 0.22));
    c = mix(c, SEA_LIT, 0.55 * smoothstep(0.58, 0.58 + 0.05 + px * 0.2, a));
    c = mix(c, SEA_DEEP * 0.92, 0.55 * smoothstep(0.60, 0.66 + px * 0.2, fbm(p.yx * vec2(1.9, 0.33) + vec2(t * 0.2, 9.0))));
    float crest = noise(vec2(p.x * 0.75 + swell * 5.0, p.y * 3.6 - t * 0.55));
    c = mix(c, mix(SEA_LIT, vec3(1.0), 0.35), 0.75 * smoothstep(0.86, 0.90, crest) * (1.0 - smoothstep(45.0, 90.0, dist)));

    // Le reflet du biscuit, en trois tons de lumière.
    float r = cookiePool(p, wob + (swell - 0.5) * 1.5);
    float broken = noise(vec2(p.x * 0.6, p.y * 3.4 + t * 0.9));
    c = mix(c, mix(c, GLOW, 0.42), (1.0 - smoothstep(1.25, 1.55, r)) * step(0.30, broken));
    c = mix(c, mix(c, GLOW, 0.80), (1.0 - smoothstep(0.85, 0.95, r)) * smoothstep(0.38, 0.44, broken));
    c = mix(c, mix(GLOW, vec3(1.0), 0.55), (1.0 - smoothstep(0.45, 0.55, r)) * smoothstep(0.56, 0.62, broken));

    // L'écume qui bat l'île, en anneaux qui s'écartent.
    float shore = length(p / vec2(15.6, 10.2)) - 1.0;
    shore += (noise(p * 0.9) - 0.5) * 0.10;
    for (int i = 0; i < 3; ++i) {
        float ph = fract(t * 0.10 + float(i) / 3.0);
        float ring = stroke(shore - 0.02 - ph * 0.20, 0.006 * (1.0 - ph) + 0.002, px * 0.05);
        c = mix(c, mix(SEA_LIT, vec3(1.0), 0.6), ring * (1.0 - ph) * step(0.42, noise(p * 1.5 + float(i) * 7.0)));
    }
    return c;
}

void main() {
    uint mat = (vWord >> 8) & 31u;
    float seed = float((vWord >> 13) & 31u);
    vec2 size = vec2(float((vWord >> 18) & 127u), float((vWord >> 25) & 63u)) * 0.125;
    vec2 p = vUv * size;
    bool mirrored = dr.user.x > 0.5;

    vec3 toEye = fr.eye.xyz - vWorld;
    float dist = length(toEye);
    vec3 view = toEye / dist;

    // Au-dessus de l'eau le monde, au-dessous son reflet : jamais l'inverse.
    if (mat != M_SEA && (mirrored ? vWorld.y > 0.0 : vWorld.y < -0.02)) discard;

    if (mat == M_SEA) {
        // Des trous en touches horizontales : c'est par là qu'on voit le reflet.
        float gap = noise(vec2(vWorld.x * 0.55 + TIME * 0.12, vWorld.z * 3.1 - TIME * 0.5));
        if (gap > 0.50 && dist < 75.0) discard;
        vec3 c = sea(vWorld, dist);
        c = mix(c, HAZE, smoothstep(45.0, 330.0, dist));
        outColor = vec4(c, depthCode(dist));
        return;
    }

    vec3 n = normalize(vNormal);
    if (dot(n, view) < 0.0) n = -n;
    float px = max(max(fwidth(p.x), fwidth(p.y)), 0.0005);
    float fine = 1.0 - smoothstep(0.03, 0.10, px);   // le petit détail s'efface au loin
    vec3 base = vColor.rgb;
    float ink = 0.0;
    float glow = 0.0;
    float edge = min(min(p.x, size.x - p.x), min(p.y, size.y - p.y));

    if (mat == M_PLAIN || mat == M_STONE || mat == M_WALL || mat == M_ROOF) {
        ink = stroke(edge, 0.016, px) * 0.85;
    }

    if (mat == M_WALL) {
        vec3 wood = mix(INK, vec3(0.42, 0.22, 0.22), 0.45);
        float floors = max(1.0, round(size.y / 1.05));
        float fh = size.y / floors;
        float bays = max(1.0, round(size.x / 0.72));
        float bw = size.x / bays;
        vec2 cell = floor(vec2(p.x / bw, p.y / fh));
        vec2 q = vec2(p.x - (cell.x + 0.5) * bw, p.y - (cell.y + 0.5) * fh);
        float h = hash2(cell + seed * 3.7 + floor(size * 8.0));
        base *= 1.0 - 0.10 * smoothstep(0.45, 0.6, noise(p * vec2(2.0, 5.0) + seed));

        float beam = stroke(edge, 0.055, px);
        beam = max(beam, stroke(abs(q.y) - fh * 0.5, 0.045, px));
        beam = max(beam, stroke(abs(q.x) - bw * 0.5, 0.030, px));
        bool open = h > 0.34;
        if (!open) {
            float s = h > 0.17 ? 1.0 : -1.0;
            beam = max(beam, stroke((q.x * s / bw - q.y / fh) * min(bw, fh) * 0.75, 0.028, px));
        }
        base = mix(base, wood, beam);

        bool door = cell.y < 0.5 && abs(cell.x + 0.5 - bays * 0.5) < 0.51 && seed < 20.0;
        if (door) {
            vec2 dq = q + vec2(0.0, fh * 0.12);
            float d = rect(dq, vec2(0.19, fh * 0.36), px);
            base = mix(base, wood * 0.75, rect(dq, vec2(0.23, fh * 0.40), px));
            base = mix(base, mix(vec3(0.55, 0.22, 0.25), vec3(0.16, 0.36, 0.45), step(10.0, seed)), d);
            glow = rect(dq - vec2(0.0, fh * 0.20), vec2(0.10, 0.07), px);
        } else if (open) {
            vec2 hw = vec2(min(0.19, bw * 0.30), fh * 0.27);
            float frame = rect(q, hw + 0.045, px);
            float pane = rect(q, hw, px);
            float cross_ = max(stroke(q.x, 0.012, px), stroke(q.y - 0.03, 0.012, px)) * fine;
            bool on = hash2(cell * 1.7 + seed * 9.1 + 4.0) < LIT_SHARE;
            // Quelqu'un passe devant la lampe, de temps en temps.
            float flick = on ? 0.88 + 0.12 * step(0.25, hash2(vec2(h * 90.0, floor(TIME * 0.7 + h * 9.0)))) : 0.0;
            vec3 dark = mix(SKY_MID, INK, 0.45);
            vec3 glass = on ? LAMPLIT * flick : mix(dark, SKY_LOW, 0.35 * step(q.x + q.y, 0.0));
            base = mix(base, wood, frame);
            base = mix(base, glass, pane * (1.0 - cross_));
            glow = on ? pane * (1.0 - cross_) * flick : 0.0;
            // La jardinière.
            if (h > 0.70) base = mix(base, mix(LEAF_A, LEAF_B, step(0.5, noise(p * 14.0))), rect(q + vec2(0.0, hw.y + 0.07), vec2(hw.x + 0.05, 0.05), px));
        }
    } else if (mat == M_ROOF) {
        float rh = 0.20, tw = 0.24;
        float row = floor(p.y / rh);
        float x = p.x / tw + mod(row, 2.0) * 0.5;
        float col = floor(x);
        vec2 q = vec2(fract(x) - 0.5, fract(p.y / rh));
        float v = hash2(vec2(col, row) + seed * 5.0);
        base *= 1.0 + (step(0.72, v) * 0.16 - step(v, 0.22) * 0.13) * fine;
        float scallop = q.y - (0.5 - sqrt(max(0.0, 0.25 - q.x * q.x))) * 0.9;
        ink = max(ink, stroke(scallop * rh, 0.010, px) * 0.42 * fine);
        base = mix(base, base * 0.80, smoothstep(0.35, 0.0, vUv.y) * 0.5);
    } else if (mat == M_STONE || mat == M_ARCH) {
        if (mat == M_ARCH) {
            vec2 q = vec2((p.x - size.x * 0.5) / (size.x * 0.40), p.y / (size.y * 0.74));
            float r = length(q);
            if (r < 1.0) discard;
            ink = max(stroke((r - 1.0) * size.x * 0.4, 0.03, px), stroke((r - 1.16) * size.x * 0.4, 0.015, px));
        }
        float rh = 0.28;
        float row = floor(p.y / rh);
        float x = p.x / 0.55 + hash1(row + seed) ;
        vec2 q = vec2(fract(x) * 0.55, fract(p.y / rh) * rh);
        float v = hash2(vec2(floor(x), row) + seed);
        base *= 1.0 + (step(0.70, v) * 0.13 - step(v, 0.25) * 0.13) * fine;
        float joint = max(stroke(min(q.x, 0.55 - q.x), 0.008, px), stroke(min(q.y, rh - q.y), 0.008, px));
        ink = max(ink, joint * 0.45 * step(0.35, noise(p * 1.7 + seed)) * fine);
    } else if (mat == M_ROCK) {
        // Des hachures verticales, comme au pinceau sec.
        base = mix(base, CLOUD_SHADE, 0.55);
        float a = atan(vNormal.x, vNormal.z) * 4.0;
        float s = noise(vec2(a * 2.2 + seed, vWorld.y * 0.22)) * 0.6 + noise(vec2(a * 6.0, vWorld.y * 0.5)) * 0.4;
        base *= mix(1.0, 0.78, smoothstep(0.50, 0.53, s));
        base = mix(base, base * 1.28, smoothstep(0.66, 0.69, noise(vec2(a * 4.0 + 5.0, vWorld.y * 0.35))));
        base = mix(base, base * vec3(0.86, 0.84, 0.95), step(0.5, fract(vWorld.y * 0.16 + noise(vec2(a, vWorld.y * 0.3)) * 0.5)));
        ink = 0.35 * stroke(s - 0.505, 0.006, fwidth(s)) * fine;
    } else if (mat == M_LEAF) {
        float m = noise(vWorld.xy * 5.0 + seed) * 0.6 + noise(vWorld.zy * 9.0) * 0.4;
        base = mix(LEAF_B, LEAF_A, smoothstep(0.42, 0.46, m + n.y * 0.28 + n.x * -0.10));
        base = mix(base, mix(LEAF_A, vec3(1.0), 0.55), smoothstep(0.80, 0.83, m + n.y * 0.22));
    } else if (mat == M_SAIL) {
        float s = step(0.5, fract(vUv.y * 3.0));
        base = mix(base, vec3(0.98, 0.93, 0.86), s);
        ink = stroke(abs(fract(vUv.y * 6.0) - 0.5) - 0.5, 0.04, fwidth(vUv.y) * 6.0) * 0.4;
    } else if (mat == M_LAMP) {
        glow = 0.9 + 0.1 * sin(TIME * 3.0 + seed * 1.7);
    }

    float ndl = dot(n, -normalize(fr.sunDir.xyz));
    vec3 toCookie = COOKIE_POS - vWorld;
    if (mirrored) toCookie.y = -COOKIE_POS.y - vWorld.y;
    float far = length(toCookie);
    float lamp = max(dot(n, toCookie / far), 0.0) * clamp(1.0 - far / 46.0, 0.0, 1.0);
    vec3 c;

    if (mat == M_COOKIE) {
        vec4 texel = texture(tex, vec3(vUv, float(vWord & 255u)));
        base = texel.rgb * vColor.rgb;
        // Le relief compte à moitié : on veut les masses, pas la photo.
        vec3 flat_ = normalize(mat3(dr.model) * vec3(0.0, sign(dot(vNormal, dr.model[1].xyz)), 0.0));
        vec3 soft = normalize(mix(n, dot(flat_, view) < 0.0 ? -flat_ : flat_, 0.45));
        ndl = dot(soft, -normalize(fr.sunDir.xyz));
        // Trois tons francs ; la lanterne éclaire aussi du dedans.
        float k = ndl * 0.80 + soft.y * 0.25 + 0.24;
        float a = smoothstep(0.30, 0.36, k) * 0.55 + smoothstep(0.66, 0.72, k) * 0.45;
        c = base * mix(mix(SHADE, vec3(1.0, 0.72, 0.52), 0.62), mix(LIGHT, vec3(1.02, 0.97, 0.90), 0.65), a);
        c += base * GLOW * (0.05 + 0.05 * sin(TIME * 1.3));
        float rim = 1.0 - max(dot(n, view), 0.0);
        c += GLOW * smoothstep(0.62, 0.74, rim) * 0.34;
        // Un éclat sur le chocolat.
        vec3 hv = normalize(view - normalize(fr.sunDir.xyz));
        c += vec3(1.0, 0.86, 0.80) * smoothstep(0.90, 0.93, dot(n, hv)) * (1.0 - texel.a) * 0.20;
    } else if (mat == M_SMOKE) {
        c = mix(CLOUD_SHADE, mix(CLOUD_LIT, vec3(1.0), 0.45), 0.80 + 0.20 * smoothstep(-0.10, 0.0, n.y - n.x * 0.4));
    } else if (mat == M_PETAL) {
        vec2 q = vUv * 2.0 - 1.0;
        if (dot(q, q) > 1.0 || (q.x > 0.55 && abs(q.y) < 0.18)) discard;
        c = mix(LEAF_A, vec3(1.0), 0.25);
    } else if (mat == M_BIRD) {
        c = base * mix(SHADE, LIGHT, 0.6);
    } else {
        float lit = smoothstep(0.10, 0.15, ndl);
        float hi = smoothstep(0.70, 0.76, ndl);
        c = base * mix(SHADE, LIGHT, lit * 0.82 + hi * 0.18);
        float warm = smoothstep(0.10, 0.13, lamp) * 0.5 + smoothstep(0.28, 0.31, lamp) * 0.5;
        c += base * GLOW * warm * 0.36;
        // Le pied des choses baigne dans la brume de l'eau.
        c = mix(c, HAZE, 0.30 * (1.0 - smoothstep(0.0, 3.0, abs(vWorld.y))));
        c *= 1.0 + (step(0.5, noise(vWorld.xy * 1.9 + vWorld.z)) - 0.5) * 0.045;
    }

    c = mix(c, mix(INK, c * 0.35, 0.35), ink);
    c = mix(c, (mat == M_LAMP ? base : LAMPLIT) * 1.35, glow * 0.92);
    float haze = smoothstep(46.0, 135.0, dist) * 0.86;
    c = mix(c, HAZE, haze);

    float code = depthCode(dist);
    if (mirrored) {
        // Vu dans l'eau : plus sombre, teinté, et à la profondeur de la surface.
        c = mix(c, SEA_DEEP, 0.38);
        c = mix(c, SEA_LIT, 0.10);
        float t = fr.eye.y / max(fr.eye.y - vWorld.y, 0.001);
        code = depthCode(dist * t);
    }
    outColor = vec4(c, code);
}
