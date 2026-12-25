import { RenderStyle, SandboxConfig } from '../types';

export const SHADER_STYLE_INFO: Record<
  RenderStyle,
  { label: string; glslSnippet: string }
> = {
  pbr: {
    label: 'Photorealistic PBR',
    glslSnippet: `// PBR Fragment Shader (Cook-Torrance BRDF)
uniform float uRoughness;
uniform float uMetalness;
uniform vec3 uSunColor;
vec3 fresnelSchlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}`,
  },
  toon: {
    label: 'Toon / Cel-Shaded',
    glslSnippet: `// Cel-Shaded Ramp Quantization
float ndotl = dot(normalize(vNormal), normalize(uSunDir));
float ramp = smoothstep(0.0, 0.05, ndotl) * 0.6 + smoothstep(0.55, 0.6, ndotl) * 0.4;
gl_FragColor = vec4(uBaseColor * (0.35 + ramp), 1.0);`,
  },
  lowpoly: {
    label: 'Low-Poly / Stylized',
    glslSnippet: `// Flat-Shaded Faceted Normals
vec3 fdx = dFdx(vWorldPos);
vec3 fdy = dFdy(vWorldPos);
vec3 flatNormal = normalize(cross(fdx, fdy));`,
  },
  psx: {
    label: 'Retro PSX / 32-bit',
    glslSnippet: `// PS1 Vertex Jitter & Affine Grid Snap
vec4 clipPos = uProjection * uModelView * vec4(position, 1.0);
clipPos.xyz = floor(clipPos.xyz * 120.0) / 120.0;`,
  },
  synthwave: {
    label: 'Synthwave / Neon',
    glslSnippet: `// Neon Grid & Rim Glow
float rim = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.0);
vec3 neon = mix(vec3(0.95, 0.1, 0.65), vec3(0.0, 0.9, 1.0), rim);`,
  },
  wireframe: {
    label: 'Technical Wireframe / Blueprint',
    glslSnippet: `// Barycentric Edge Wireframe
float edge = min(min(vBary.x, vBary.y), vBary.z);
float line = 1.0 - smoothstep(0.0, 0.03, edge);`,
  },
};

export function generateExportPayload(config: SandboxConfig) {
  return {
    engine: 'Terrain & Shader Sandbox v1.5',
    timestamp: new Date().toISOString(),
    activeShader: config.renderStyle,
    glsl: SHADER_STYLE_INFO[config.renderStyle].glslSnippet,
    config,
  };
}
