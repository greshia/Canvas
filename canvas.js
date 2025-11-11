/* canvas.js
  Controla la interacción con el DOM, selección de herramientas, dibujo libre y gestión de estado.
*/
(function(){
  const canvas = document.getElementById('drawingCanvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const tools = document.querySelectorAll('.tool');
  const sizeEl = document.getElementById('size');
  const strokeEl = document.getElementById('strokeColor');
  const fillEl = document.getElementById('fillColor');
  const fillToggle = document.getElementById('fillToggle');
  const currentToolLabel = document.getElementById('currentTool');
  const imageLoader = document.getElementById('imageLoader');
  const undoStack = [];
  let width, height, scale = window.devicePixelRatio || 1;
  let tool = 'brush';
  let drawing = false;
  let start = {x:0,y:0}, last = {x:0,y:0};

  function resizeCanvas(){
    const wrap = canvas.parentElement;
    width = Math.max(800, wrap.clientWidth - 24);
    height = Math.max(500, wrap.clientHeight - 24);
    // scale for crispness
    canvas.width = Math.floor(width * scale);
    canvas.height = Math.floor(height * scale);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    redrawFromHistory();
  }

  window.addEventListener('resize', () => { resizeCanvas(); });
  resizeCanvas();

  // Tool selection
  tools.forEach(btn => {
    btn.addEventListener('click', ()=>{
      tools.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      tool = btn.dataset.tool;
      currentToolLabel.textContent = btn.title || tool;
      if (tool === 'image') imageLoader.click();
    });
  });
  // Activate default tool
  document.querySelector('.tool[data-tool="brush"]').classList.add('active');

  function pointerToCanvas(e){
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left), y: (clientY - rect.top) };
  }

  function pushUndo(){
    try {
      const data = canvas.toDataURL('image/png');
      undoStack.push(data);
      if (undoStack.length > 30) undoStack.shift();
    } catch(e){ console.warn('no undo:', e); }
  }

  function redrawFromHistory(){
    if (undoStack.length === 0) {
      // clear to white background
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0,0,canvas.width/scale,canvas.height/scale);
      return;
    }
    const img = new Image();
    img.onload = ()=> { ctx.clearRect(0,0,canvas.width,canvas.height); ctx.drawImage(img,0,0,canvas.width/scale,canvas.height/scale); };
    img.src = undoStack[undoStack.length-1];
  }

  // Basic drawing state
  function setCtxStyles(){
    ctx.lineWidth = Number(sizeEl.value);
    ctx.strokeStyle = strokeEl.value;
    ctx.fillStyle = fillEl.value;
    ctx.globalCompositeOperation = (tool === 'erase') ? 'destination-out' : 'source-over';
  }

  // Start drawing
  function down(e){
    e.preventDefault();
    drawing = true;
    start = pointerToCanvas(e);
    last = {...start};
    setCtxStyles();
    if (tool === 'brush' || tool === 'erase') {
      pushUndo();
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
    } else {
      // save snapshot to allow previewing
      pushUndo();
    }
  }

  function move(e){
    if (!drawing) return;
    const p = pointerToCanvas(e);
    setCtxStyles();
    if (tool === 'brush' || tool === 'erase') {
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    } else {
      // preview: restore last saved state and draw preview shape
      const img = new Image();
      img.onload = ()=>{
        ctx.clearRect(0,0,canvas.width/scale,canvas.height/scale);
        ctx.drawImage(img,0,0,canvas.width/scale,canvas.height/scale);
        drawShapePreview(start.x, start.y, p.x, p.y);
      };
      img.src = undoStack[undoStack.length-1];
    }
  }

  function up(e){
    if (!drawing) return;
    drawing = false;
    const p = pointerToCanvas(e);
    setCtxStyles();
    if (tool === 'brush' || tool === 'erase') {
      ctx.closePath();
    } else {
      // final draw onto canvas
      drawShapePreview(start.x, start.y, p.x, p.y, true);
    }
  }

  function drawShapePreview(x1,y1,x2,y2, finalize=false){
    const opts = { fill: fillToggle.checked };
    if (finalize) {
      // final draw will be permanent on canvas
      ctx.beginPath();
    }
    ctx.lineWidth = Number(sizeEl.value);
    ctx.strokeStyle = strokeEl.value;
    ctx.fillStyle = fillEl.value;
    switch(tool){
      case 'line': Figuras.line(ctx,x1,y1,x2,y2,opts); break;
      case 'rect': Figuras.rect(ctx,x1,y1,x2,y2,opts); break;
      case 'circle': Figuras.circle(ctx,x1,y1,x2,y2,opts); break;
      case 'star': Figuras.star(ctx,x1,y1,x2,y2,opts); break;
      default: break;
    }
  }

  // Events
  canvas.addEventListener('mousedown', down);
  canvas.addEventListener('touchstart', down, {passive:false});
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('touchmove', move, {passive:false});
  window.addEventListener('mouseup', up);
  window.addEventListener('touchend', up);

  // Buttons
  document.getElementById('clear').addEventListener('click', ()=>{
    pushUndo();
    ctx.clearRect(0,0,canvas.width/scale,canvas.height/scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,canvas.width/scale,canvas.height/scale);
  });

  document.getElementById('undo').addEventListener('click', ()=>{
    if (undoStack.length < 2) {
      // reset
      undoStack.length = 0;
      redrawFromHistory();
      return;
    }
    undoStack.pop();
    redrawFromHistory();
  });

  document.getElementById('download').addEventListener('click', ()=>{
    const link = document.createElement('a');
    link.download = 'mi_dibujo.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  // Image upload
  imageLoader.addEventListener('change', (e)=>{
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      const img = new Image();
      img.onload = function(){
        pushUndo();
        // draw image centered and scaled to fit
        const cw = canvas.width/scale, ch = canvas.height/scale;
        const ratio = Math.min(cw/img.width, ch/img.height, 1);
        const w = img.width * ratio, h = img.height * ratio;
        const x = (cw - w)/2, y = (ch - h)/2;
        ctx.drawImage(img, x, y, w, h);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    // reset input value so same file can be selected again
    e.target.value = '';
    // switch back to brush
    document.querySelector('.tool[data-tool="brush"]').click();
  });

  // Touch-friendly: prevent scrolling when touching canvas
  canvas.addEventListener('touchstart', (e)=>{ e.preventDefault(); }, {passive:false});

  // Initialize canvas with white background
  pushUndo();
  // ensure initial white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,canvas.width/scale,canvas.height/scale);

  // small helper to export the app state (not necessary, but useful)
  window.appState = {
    getCanvasDataURL: ()=> canvas.toDataURL(),
    setTool: (t)=> { document.querySelector('.tool[data-tool="'+t+'"]').click(); }
  };

})();
