// Fluffy plush fur: N see-through shells drawn outside each furry part (one instanced draw per part).
// Each shell keeps only the strands that reach that far, so strands taper, droop a little and get lighter at the tips.
// Fur is pushed down to nothing where clothes, hats or glasses sit, so nothing pokes through.
import { THREE } from './core.js';

const N = 26;

// parts: [{ mesh, len, face, cov:[[a,b],...] (polar angles from +y where fur is flattened) }]
export function furify(parts, n = N) {
  for (const p of parts) addFur(p, n);
}

function addFur({ mesh, len, face = false, fine = false, cov = [], soft = 1, order = -2 }, n) {
  const c = merge(cov), u = new THREE.Vector4(-1, -1, -1, -1);
  if (c[0]) { u.x = c[0][0]; u.y = c[0][1]; } if (c[1]) { u.z = c[1][0]; u.w = c[1][1]; }
  const base = mesh.material;
  // roots sit in shadow, which is what makes a coat look deep
  const root = base.clone(); root.customProgramCacheKey = () => 'furroot';
  root.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= .74; reflectedLight.directDiffuse *= .8;'); };
  mesh.material = root;
  const m = base.clone(); m.customProgramCacheKey = () => fine ? 'furF' : 'fur'; m.transparent = true; m.depthWrite = false;
  m.onBeforeCompile = sh => {
    sh.uniforms.uLen = { value: len }; sh.uniforms.uN = { value: n }; sh.uniforms.uCov = { value: u }; sh.uniforms.uFace = { value: face ? 1 : 0 }; sh.uniforms.uSoft = { value: soft };
    sh.vertexShader = (fine ? 'varying float vM;\n' : '') + 'uniform float uLen; uniform float uN; uniform vec4 uCov; uniform float uFace; uniform float uSoft; varying vec3 vFp; varying float vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float k = (float(gl_InstanceID) + 1.) / uN; vK = k; vFp = position;
      vec3 on = normalize(objectNormal);
      float th = acos(clamp(normalize(position).y, -1., 1.));
      float msk = 1. - uFace * smoothstep(.6, .92, on.z) * .72; // short fur on the muzzle, full fluff on the cheeks
      // keep the eyes clear and let the blush show through
      float de = min(distance(position, vec3(.145, -.02, .345)), distance(position, vec3(-.145, -.02, .345)));
      float db = min(distance(position, vec3(.234, -.116, .3)), distance(position, vec3(-.234, -.116, .3)));
      msk *= mix(1., smoothstep(.1, .155, de) * (.3 + .7 * smoothstep(.05, .12, db)), uFace);
      // under clothes the fur lies flat (uSoft 1) or just gets shorter (under hats, so open crowns don't show a bald spot)
      msk *= 1. - uSoft * smoothstep(uCov.x - .08, uCov.x, th) * (1. - smoothstep(uCov.y, uCov.y + .08, th));
      msk *= 1. - uSoft * smoothstep(uCov.z - .08, uCov.z, th) * (1. - smoothstep(uCov.w, uCov.w + .08, th));
      ${fine ? 'vM = smoothstep(.3, .85, msk);' : ''} transformed += on * uLen * k * msk;
      transformed.y -= uLen * k * k * .45 * msk;`);
    sh.fragmentShader = (fine ? 'varying float vM;\n' : '') + 'varying vec3 vFp; varying float vK;\nfloat fh3(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        // soft wisps: each shell adds a little see-through fuzz, so edges blend instead of breaking into pixels
        vec3 fp = vFp * 105.; vec3 cl = floor(fp); float n = fh3(cl);
        vec3 ctr = vec3(fh3(cl + 7.1), fh3(cl + 3.7), fh3(cl + 1.3)) * .4 + .3;
        float clump = fh3(floor(vFp * 12.));
        float sl = .5 + .25 * n + .25 * clump;
        float t = vK / sl, dd = length(fract(fp) - ctr), rr = .62 * (1. - t * t) + .16, fw = clamp(fwidth(dd) * 1.1, .04, .32);
        float furA = (1. - smoothstep(rr - fw, rr + fw, dd)) * (1. - smoothstep(.55, 1., t)) * (1. - smoothstep(.97, 1.03, vK / sl));
        // strands smaller than a couple of pixels shimmer as the kitty moves: there, fade to smooth even fuzz instead
        float lod = smoothstep(.35, .9, length(fwidth(fp)));
        float even = .55 * (1. - smoothstep(.4, 1., vK));
        furA = mix(mix(furA, even, .1), even, lod) * .92;
        if (furA < .01) discard;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(.8, 1.1, vK) * ' + (fine ? 'mix(1., mix(.86, 1.12, fh3(cl + 2.9)) * mix(.92, 1.05, clump), .12 + .88 * vM)' : 'mix(.86, 1.12, fh3(cl + 2.9)) * mix(.92, 1.05, clump)') + '; diffuseColor.a = furA;')
      // light catching the fuzzy tips at the edges, like a real plush toy
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5) * .16 * vK;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix(.78, 1., vK);');
  };
  const s = new THREE.InstancedMesh(mesh.geometry, m, n);
  s.castShadow = false; s.receiveShadow = false; s.frustumCulled = false; s.raycast = () => {}; s.userData.fur = true; s.renderOrder = order;
  mesh.add(s);
}

// join overlapping cover ranges and keep the two widest
function merge(list) {
  const a = list.filter(r => r && r[1] > r[0]).map(r => [r[0], r[1]]).sort((x, y) => x[0] - y[0]), out = [];
  for (const r of a) { const l = out[out.length - 1]; if (l && r[0] <= l[1] + .05) l[1] = Math.max(l[1], r[1]); else out.push(r); }
  return out.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, 2);
}
