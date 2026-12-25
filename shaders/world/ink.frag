#version 450
// ink.frag — le trait : là où la profondeur saute, un contour à la plume, posé du côté
// de l'objet le plus proche, d'épaisseur un peu inégale.
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "common.glsl"
#include "post.glsl"

layout(location = 0) out vec4 outColor;

float code(vec2 o) { return texture(prevColor, vUv + o * fr.target.zw).a; }

void main() {
    vec4 here = texture(prevColor, vUv);
    float w = fr.target.y / 900.0 * mix(0.85, 1.75, noise(vUv * vec2(34.0, 22.0)));
    float c = here.a;
    float e = max(code(vec2(w, 0)) + code(vec2(-w, 0)) - 2.0 * c, 0.0)
            + max(code(vec2(0, w)) + code(vec2(0, -w)) - 2.0 * c, 0.0);
    // Le trait pâlit au loin : la perspective aérienne vaut aussi pour l'encre.
    float ink = smoothstep(0.006, 0.020, e) * (1.0 - smoothstep(0.56, 0.74, c));
    outColor = vec4(mix(here.rgb, mix(INK, here.rgb * 0.30, 0.30), ink * 0.90), 1.0);
}
