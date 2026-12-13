precision mediump float;
/** @resolution */
uniform vec2 u_resolution;
/** @label Content */
uniform sampler2D u_content;
/** @label Pixel size @default 3 */
uniform float u_pixelSize;
void main(){ vec2 cell=(floor(gl_FragCoord.xy/u_pixelSize)+0.5)*u_pixelSize; gl_FragColor=texture2D(u_content,cell/u_resolution); }