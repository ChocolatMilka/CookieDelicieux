#version 450
// blur.frag — la lueur : un flou dans une direction (`dr.user.xy`, en pixels). Avec
// `dr.user.z`, il ne garde d'abord que ce qui brille.
#extension GL_GOOGLE_include_directive : require
#include "frame.glsl"
#include "post.glsl"

layout(location = 0) out vec4 outColor;

vec3 pick(vec2 uv) {
    vec3 c = texture(prevColor, uv).rgb;
    if (dr.user.z > 0.5) {
        float y = max(c.r, max(c.g, c.b * 0.8));
        c *= smoothstep(0.82, 1.15, y);
    }
    return c;
}

void main() {
    vec2 s = dr.user.xy * fr.target.zw * (fr.target.y / 900.0);
    vec3 sum = pick(vUv) * 0.16;
    float w[6] = float[6](0.145, 0.115, 0.080, 0.045, 0.022, 0.013);
    for (int i = 0; i < 6; ++i) {
        sum += (pick(vUv + s * float(i + 1)) + pick(vUv - s * float(i + 1))) * w[i];
    }
    outColor = vec4(sum, 1.0);
}
