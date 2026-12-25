#version 450
// sky.frag — le décor peint : un dégradé, des bancs de nuages festonnés cernés de
// traits clairs, des étoiles, et le halo du biscuit.
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "common.glsl"

layout(set = 1, binding = 0) uniform sampler2DArray tex;
layout(location = 0) in vec2 vUv;
layout(location = 0) out vec4 outColor;

// Distance signée à un banc de nuages : une rangée de bosses posées sur une ligne.
float bank(vec2 q, float seed) {
    float d = q.y;
    float cell = floor(q.x);
    for (int i = -2; i <= 2; ++i) {
        float k = cell + float(i);
        float big = hash1(k * 1.31 + seed);
        vec2 c = vec2(k + 0.5 + (hash1(k + seed * 3.1) - 0.5) * 0.7, (hash1(k * 2.7 + seed) - 0.35) * 0.55);
        d = min(d, length((q - c) * vec2(1.0, 1.12)) - (0.42 + 0.50 * big * big));
    }
    return d;
}

void main() {
    vec4 h = fr.invViewProj * vec4(vUv * 2.0 - 1.0, 0.7, 1.0);
    vec3 d = normalize(h.xyz / h.w - fr.eye.xyz);
    float code = 1.0;
    bool below = d.y < 0.0;
    if (below) {
        code = depthCode(fr.eye.y / max(-d.y, 0.0001));
        d.y = -d.y;
        float sway = noise(vec2(d.x * 60.0, d.y * 160.0 + TIME)) - 0.5;
        d.y += sway * 0.02;
    }
    float e = d.y;
    float az = atan(d.x, -d.z);
    vec3 c = skyRamp(e);

    // Étoiles : une par case, une sur quelques-unes allumée, qui scintille.
    vec2 g = vec2(az * 34.0, e * 40.0);
    vec2 gi = floor(g);
    float s = hash2(gi);
    float r = length(fract(g) - 0.3 - 0.4 * vec2(hash1(s * 91.0), hash1(s * 57.0)));
    float tw = 0.65 + 0.35 * sin(TIME * (1.0 + s * 3.0) + s * 40.0);
    c = mix(c, vec3(1.0, 0.96, 0.88), STARS * step(0.78, s) * smoothstep(0.02, 0.24, e) * tw * (1.0 - smoothstep(0.03, 0.075 + s * 0.03, r)));

    vec3 toC = COOKIE_POS - fr.eye.xyz;
    float size = COOKIE_R / length(toC);
    vec3 cd = normalize(toC);
    vec3 side = normalize(cross(cd, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(side, cd);
    vec2 hp = vec2(dot(d, side), dot(d, up)) / size;
    float ratio = dot(d, cd) > 0.0 ? length(hp) : 99.0;

    // Des rayons d'affiche, qui tournent lentement.
    float ang = atan(hp.y, hp.x);
    float ray = smoothstep(-0.12, 0.12, sin(ang * 14.0 + TIME * 0.12 + sin(ang * 3.0) * 0.8));
    c = mix(c, mix(SKY_LOW, GLOW, 0.5), ray * 0.17 * (1.0 - smoothstep(1.2, 5.2, ratio)));

    for (int i = 0; i < 5; ++i) {
        float f = float(i) / 4.0;                       // 0 au loin, 1 devant
        float scale = mix(15.0, 7.5, f);
        float foot = mix(0.215, 0.018, pow(f, 0.8));
        vec2 q = vec2(az * scale + TIME * mix(0.006, 0.026, f) + float(i) * 13.7, (e - foot) * scale * 1.25);
        q.y += (noise(vec2(q.x * 0.5, float(i) * 9.0)) - 0.5) * 0.9;
        float dd = bank(q, float(i) * 17.3 + 2.0);
        float w = fwidth(dd);
        float in_ = 1.0 - smoothstep(-w, w, dd);
        vec3 lit = mix(mix(CLOUD_LIT, SKY_MID, 0.45), CLOUD_LIT, f);
        vec3 sh = mix(mix(CLOUD_SHADE, SKY_MID, 0.55), CLOUD_SHADE, f);
        // Ventre sombre, tête claire, en trois aplats qui suivent les bosses.
        float b = bank(q + vec2(0.16, 0.24), float(i) * 17.3 + 2.0);
        vec3 k = mix(sh, lit, 0.30);
        k = mix(k, lit, 0.62 * smoothstep(-0.04, 0.04, b + 0.10));
        k = mix(k, sh, 0.55 * smoothstep(0.10, -0.55, q.y + noise(q * 2.0) * 0.3));
        // Le trait clair du contour, et son écho à l'intérieur.
        float line = 1.0 - smoothstep(0.012, 0.012 + 2.0 * w, abs(dd + 0.02));
        float echo = (1.0 - smoothstep(0.006, 0.006 + 1.6 * w, abs(dd + 0.17))) * smoothstep(0.46, 0.56, noise(q * vec2(1.6, 2.0) + 4.0));
        k = mix(k, mix(lit, vec3(1.0), 0.45), max(line * 0.75, echo * 0.55));
        // Près du biscuit, les nuages prennent sa couleur.
        k = mix(k, GLOW, 0.26 * (1.0 - smoothstep(1.0, 3.4, ratio)));
        c = mix(c, k, in_ * mix(0.70, 1.0, f));
    }

    // Le halo : trois disques, comme découpés dans du calque.
    float w = fwidth(ratio);
    c = mix(c, GLOW, 0.13 * (1.0 - smoothstep(2.05 - w, 2.05 + w, ratio)));
    c = mix(c, GLOW, 0.20 * (1.0 - smoothstep(1.52 - w, 1.52 + w, ratio)));
    c = mix(c, mix(GLOW, vec3(1.0), 0.4), 0.30 * (1.0 - smoothstep(0.98, 1.30, ratio)));

    c = mix(c, HAZE, 1.0 - smoothstep(0.0, 0.045, e));
    if (below) c = mix(c, SEA_DEEP, 0.42 * smoothstep(0.0, 0.10, e));
    outColor = vec4(c, code);
}
