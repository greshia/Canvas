/* figura.js
   Funciones para dibujar formas sobre un canvas context.
   Exporta un objeto `Figuras` con métodos para rectángulo, círculo, estrella y línea simple.
*/
const Figuras = (function(){
  function line(ctx, x1, y1, x2, y2, opts={}) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    if (opts.fill) ctx.fill();
    ctx.stroke();
  }

  function rect(ctx, x1, y1, x2, y2, opts={}) {
    const x = Math.min(x1,x2), y = Math.min(y1,y2);
    const w = Math.abs(x2-x1), h = Math.abs(y2-y1);
    if (opts.fill) ctx.fillRect(x,y,w,h);
    ctx.strokeRect(x,y,w,h);
  }

  function circle(ctx, x1, y1, x2, y2, opts={}) {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.abs(x2 - x1) / 2;
    const ry = Math.abs(y2 - y1) / 2;
    const r = Math.max(1, Math.min(rx, ry));
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r, 0, 0, Math.PI * 2);
    if (opts.fill) ctx.fill();
    ctx.stroke();
  }

  function star(ctx, x1, y1, x2, y2, opts={}) {
    // Draw a five-point star centered between (x1,y1) and (x2,y2)
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.abs(x2 - x1) / 2;
    const ry = Math.abs(y2 - y1) / 2;
    const rOuter = Math.max(6, Math.min(rx, ry));
    const rInner = rOuter * 0.5;
    const spikes = 5;
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    ctx.beginPath();
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * rOuter;
      y = cy + Math.sin(rot) * rOuter;
      ctx.lineTo(x, y);
      rot += Math.PI / spikes;

      x = cx + Math.cos(rot) * rInner;
      y = cy + Math.sin(rot) * rInner;
      ctx.lineTo(x, y);
      rot += Math.PI / spikes;
    }
    ctx.closePath();
    if (opts.fill) ctx.fill();
    ctx.stroke();
  }

  return { line, rect, circle, star, }
})();
