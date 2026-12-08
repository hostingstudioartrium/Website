// Whether the browser draws without a graphics card (hardware acceleration turned off, or no usable driver). It
// then draws everything on the processor, so animations and 3D should do less. Browser only; asked once per visit.
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|basic render|software|microsoft basic/i;
let answer: boolean | undefined;

export function isSoftwareRendering(): boolean {
  if (answer !== undefined) return answer;
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) {
      answer = true;
    } else {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      answer = SOFTWARE_RENDERER.test(renderer);
    }
  } catch {
    answer = true;
  }
  return answer;
}
