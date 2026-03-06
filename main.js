const video = document.getElementById("camera");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let drawingPoints = [];
let minDistance = 15;
let particles = [];

// bảng màu giống demo
const colors = ["#ffffff", "#cfefff", "#6ef7ff", "#a78bfa", "#ff6b6b"];

const hands = new Hands({
  locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
  },
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7,
});

hands.onResults((results) => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (results.multiHandLandmarks) {
    for (const landmarks of results.multiHandLandmarks) {
      // ===== VẼ SKELETON =====

      // ===== VẼ CONNECTOR =====
      ctx.strokeStyle = "#00FFFF";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";

      for (const connection of HAND_CONNECTIONS) {
        const start = landmarks[connection[0]];
        const end = landmarks[connection[1]];

        ctx.beginPath();
        ctx.moveTo(start.x * canvas.width, start.y * canvas.height);
        ctx.lineTo(end.x * canvas.width, end.y * canvas.height);
        ctx.stroke();
      }

      // ===== VẼ LANDMARK =====
      // ctx.fillStyle = "#FF5555";
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";

      for (const point of landmarks) {
        const x = point.x * canvas.width;
        const y = point.y * canvas.height;

        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // ===== Lấy TOẠ ĐỘ NGÓN =====

      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];

      const thumbX = thumbTip.x * canvas.width;
      const thumbY = thumbTip.y * canvas.height;

      const indexX = indexTip.x * canvas.width;
      const indexY = indexTip.y * canvas.height;

      // smoothing
      let smoothX = indexX;
      let smoothY = indexY;

      if (drawingPoints.length > 0) {
        const last = drawingPoints[drawingPoints.length - 1];

        smoothX = last.x * 0.7 + indexX * 0.3;
        smoothY = last.y * 0.7 + indexY * 0.3;
      }

      // ===== TÍNH KHOẢNG CÁCH PINCH =====

      const distance = Math.hypot(thumbX - indexX, thumbY - indexY);

      // ===== VẼ =====

      if (distance < 40) {
        if (drawingPoints.length === 0) {
          drawingPoints.push({
            x: indexX,
            y: indexY,
          });
        } else {
          const last = drawingPoints[drawingPoints.length - 1];

          const dx = indexX - last.x;
          const dy = indexY - last.y;

          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > minDistance) {
            drawingPoints.push({
              x: indexX,
              y: indexY,
            });
          }
        }
      }

      // ===== CHẠM NGÓN CÁI + NGÓN ÚT =====

      const pinkyTip = landmarks[20];

      const pinkyX = pinkyTip.x * canvas.width;
      const pinkyY = pinkyTip.y * canvas.height;

      const thumbPinkyDistance = Math.hypot(thumbX - pinkyX, thumbY - pinkyY);

      // nếu chạm -> xoá + tạo hiệu ứng tan

      if (thumbPinkyDistance < 40) {
        for (const p of drawingPoints) {
          particles.push({
            x: p.x,
            y: p.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 60,
          });
        }

        drawingPoints = [];
      }
    }
  }

  // ===== VẼ PARTICLE TRAIL =====

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < drawingPoints.length; i++) {
    const p = drawingPoints[i];

    const color = colors[i % colors.length];

    ctx.beginPath();

    // kích thước chấm nhỏ hơn
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);

    ctx.fillStyle = color;

    // glow mềm
    // ctx.shadowBlur = 18;
    ctx.shadowColor = color;

    ctx.fill();
  }

  // ===== PARTICLE TAN =====

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.vx;
    p.y += p.vy;

    p.life--;

    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255," + p.life / 60 + ")";
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#6ef7ff";

    ctx.fill();

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
});

const camera = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },

  width: 1280,
  height: 720,
});

camera.start();
