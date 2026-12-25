#version 450
// toon.vert — place un sommet, et anime ce qui vit : feuillage, drapeaux, fumée,
// pétales, ailes. Rien de tout cela ne coûte au processeur.
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "common.glsl"

layout(location = 0) in vec3 inPos;
layout(location = 1) in vec2 inUv;
layout(location = 2) in vec4 inNormal;
layout(location = 3) in vec4 inColor;
layout(location = 4) in uint inWord;

layout(location = 0) out vec3 vWorld;
layout(location = 1) out vec3 vNormal;
layout(location = 2) out vec2 vUv;
layout(location = 3) out vec4 vColor;
layout(location = 4) flat out uint vWord;

void main() {
    uint mat = (inWord >> 8) & 31u;
    float seed = float((inWord >> 13) & 31u);
    vec3 p = inPos;
    vec3 n = inNormal.xyz;

    if (mat == M_LEAF) {
        p.x += sin(TIME * 1.1 + p.x * 0.7 + p.z) * 0.05;
        p.y += sin(TIME * 1.7 + p.x * 1.3) * 0.03;
    } else if (mat == M_FLAG) {
        float w = sin(TIME * 5.0 - inUv.x * 5.0 + seed) * inUv.x;
        p.z += w * 0.14;
        p.y += w * 0.05;
    } else if (mat == M_SAIL) {
        p += n * sin(TIME * 1.3 + inUv.y * 3.0) * 0.05;
    } else if (mat == M_SMOKE) {
        // Une bouffée naît à la cheminée, gonfle, dérive et s'efface.
        vec3 c = inPos - n * 0.25;
        float t = fract(TIME * 0.075 + seed / 32.0);
        float r = mix(0.14, 0.66, t) * (1.0 - smoothstep(0.55, 1.0, t));
        p = c + vec3(t * t * 2.2 + sin(t * 9.0) * 0.12, t * 2.7, 0.0) + n * r;
    } else if (mat == M_PETAL) {
        // Chaque pétale tourne dans une boîte qui se referme sur elle-même.
        vec3 c = inPos + vec3(TIME * (0.8 + seed * 0.03), -TIME * (0.45 + seed * 0.012), TIME * 0.22);
        c.x += sin(TIME * 0.9 + seed * 2.0) * 0.7;
        c = vec3(mod(c.x + 34.0, 68.0) - 34.0, mod(c.y, 26.0), mod(c.z + 14.0, 48.0) - 14.0);
        float a = TIME * (1.2 + seed * 0.06) + seed;
        vec2 q = (inUv - 0.5) * vec2(0.30, 0.19);
        vec3 e1 = vec3(cos(a), sin(a) * 0.6, sin(a * 0.7));
        vec3 e2 = vec3(-sin(a) * 0.5, cos(a * 0.8), cos(a));
        p = c + e1 * q.x + e2 * q.y;
        n = vec3(0.0, 1.0, 0.0);
    } else if (mat == M_BIRD) {
        float flap = sin(TIME * dr.user.z + dr.user.y);
        p.y += flap * inUv.x * inUv.x * 0.75 + (1.0 - inUv.x) * -flap * 0.06;
    }

    vec4 world = dr.model * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(dr.model) * n;
    vUv = inUv;
    vColor = inColor;
    vWord = inWord;
    gl_Position = fr.viewProj * world;
}
