#version 450
// finish.frag — la dernière main : la lueur ajoutée, le grain du papier, les bords
// un peu assombris.
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "common.glsl"
#include "post.glsl"

layout(location = 0) out vec4 outColor;

void main() {
    vec3 c = texture(baseColor, vUv).rgb;
    vec3 b = texture(prevColor, vUv).rgb;
    c = c + b * BLOOM * (1.0 - 0.45 * clamp(c, 0.0, 1.0));
    float y = dot(c, vec3(0.30, 0.59, 0.11));
    c = mix(vec3(y), c, 1.08);
    vec2 px = vUv * fr.target.xy;
    float paper = noise(px * 0.35) * 0.5 + noise(px * vec2(0.09, 0.8)) * 0.5;
    c *= 0.985 + 0.03 * paper;
    vec2 q = vUv - 0.5;
    c = mix(c, c * mix(INK, vec3(1.0), 0.55), smoothstep(0.42, 0.95, length(q * vec2(1.05, 1.15))));
    outColor = vec4(c, 1.0);
}
