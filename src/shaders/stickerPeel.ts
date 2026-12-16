export const stickerPeelVertexShader = /* glsl */ `
  uniform float uPeelProgress;
  uniform float uCurlRadius;
  uniform vec2 uSize;

  varying vec2 vUv;
  varying float vFoldShadow;
  varying float vCurlShade;

  void main() {
    vUv = uv;

    vec3 pos = position;
    vec2 p = pos.xy;

    // Diagonal peel direction: from bottom-right (+R, -R) toward top-left (-R, +R)
    vec2 n = normalize(vec2(-1.0, 1.0));

    // Circular sticker radius along any direction is half the plane width
    float halfSpan = 0.5 * uSize.x;
    float totalSpan = halfSpan * 2.0 + 3.14159265 * uCurlRadius;

    // Moving fold line origin along normal n
    float foldDist = -halfSpan + uPeelProgress * totalSpan;
    vec2 foldOrigin = n * foldDist;

    // Signed distance along n: negative = behind fold line (being peeled)
    float d = dot(p - foldOrigin, n);

    vFoldShadow = 0.0;
    vCurlShade = 1.0;

    if (d < 0.0) {
      float arcDist = -d;
      float r = max(uCurlRadius, 0.05);
      float theta = arcDist / r;
      float pi = 3.14159265;

      if (theta <= pi) {
        // Wrap smoothly around cylinder surface keeping arc length exact
        float deltaAlongN = -sin(theta) * r;
        float zLift = r * (1.0 - cos(theta));
        pos.xy = p - n * d + n * deltaAlongN;
        pos.z += zLift;
        vCurlShade = 0.74 + 0.26 * abs(sin(theta));
        vFoldShadow = smoothstep(0.0, r * 1.15, arcDist) * 0.32;
      } else {
        // Continue flat tangent on top of cylinder (flipped vinyl backing)
        float extra = arcDist - pi * r;
        pos.xy = p - n * d + n * extra;
        pos.z += 2.0 * r;
        vCurlShade = 0.95;
        vFoldShadow = 0.1;
      }
    } else {
      // Subtle ambient contact shadow right next to the fold crease on the front face
      vFoldShadow = (1.0 - smoothstep(0.0, 0.28, d)) * 0.2 * smoothstep(0.02, 0.14, uPeelProgress);
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const stickerPeelFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vFoldShadow;
  varying float vCurlShade;

  void main() {
    // Crisp circular die-cut mask in UV space
    float dist = length(vUv - 0.5) - 0.492;
    float mask = 1.0 - smoothstep(-0.0035, 0.0035, dist);
    if (mask < 0.01) discard;

    if (gl_FrontFacing) {
      vec4 texColor = texture2D(uTexture, vUv);
      vec3 lit = texColor.rgb * (1.0 - vFoldShadow);
      gl_FragColor = vec4(lit, texColor.a * mask * uOpacity);
    } else {
      // Matte white vinyl sticker backing with soft edge hairline
      vec3 vinylBack = vec3(0.985, 0.984, 0.976) * vCurlShade;
      float border = smoothstep(-0.016, -0.003, dist);
      vinylBack = mix(vinylBack, vec3(0.84, 0.86, 0.89), border * 0.55);
      gl_FragColor = vec4(vinylBack, mask * uOpacity);
    }
  }
`;
