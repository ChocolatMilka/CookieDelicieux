// common.glsl — ce que tous les shaders du monde partagent : la palette, le bruit,
// et la profondeur rangée dans l'alpha pour la passe d'encre.
//
// Les numéros de `fr.user` répondent à src/world/themes.axle et src/world/viewer.axle,
// les matières à src/world/kit.axle.

#define TIME        fr.user[0].x
#define COOKIE_POS  fr.user[1].xyz
#define COOKIE_R    fr.user[1].w
#define SKY_TOP     fr.user[2].rgb
#define SKY_MID     fr.user[3].rgb
#define SKY_LOW     fr.user[4].rgb
#define CLOUD_LIT   fr.user[5].rgb
#define CLOUD_SHADE fr.user[6].rgb
#define INK         fr.user[7].rgb
#define LIGHT       fr.user[8].rgb
#define SHADE       fr.user[9].rgb
#define SEA_DEEP    fr.user[10].rgb
#define SEA_LIT     fr.user[11].rgb
#define GLOW        fr.user[12].rgb
#define HAZE        fr.user[13].rgb
#define LAMPLIT     fr.user[14].rgb
#define LEAF_A      fr.user[15].rgb
#define LEAF_B      fr.user[16].rgb
#define STARS       fr.user[18].x
#define LIT_SHARE   fr.user[18].y
#define BLOOM       fr.user[18].z

#define M_PLAIN  0u
#define M_WALL   1u
#define M_ROOF   2u
#define M_STONE  3u
#define M_LEAF   4u
#define M_SEA    5u
#define M_COOKIE 6u
#define M_ROCK   7u
#define M_SAIL   8u
#define M_LAMP   9u
#define M_SMOKE  10u
#define M_PETAL  11u
#define M_FLAG   12u
#define M_BIRD   13u
#define M_ARCH   14u
#define M_LID    15u

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x),
               mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
    return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.28 + noise(p * 4.1 + 3.3) * 0.17;
}

// Distance à l'œil, en log : 1 est le ciel. Un écart y vaut le même rapport partout.
float depthCode(float dist) { return clamp(log2(max(dist, 1.0)) / 10.0, 0.0, 0.98); }

// Le ciel sans nuages, pour un rayon d'élévation `e` (sinus).
vec3 skyRamp(float e) {
    vec3 c = mix(SKY_LOW, SKY_MID, smoothstep(-0.02, 0.20, e));
    return mix(c, SKY_TOP, smoothstep(0.14, 0.62, e));
}
