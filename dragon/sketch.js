
let videoElement;
let faceMesh;

let cameraReady = false;
let sendingFrame = false;
let faceData = null;

let glasses = {
  x: 0,
  y: 0,
  scale: 1,
  roll: 0,
  yaw: 0
};

let mouthOpen = 0;
let mouthPosition = { x: 0, y: 0 };

let fireParticles = [];
let sparks = [];

let lastFireTime = 0;

// --------------------------------------------------
// SETUP
// --------------------------------------------------

function setup() {
  setAttributes("alpha", true);
  setAttributes("antialias", true);

  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(1);

  camera(0, 0, 1000, 0, 0, 0, 0, 1, 0);

  ortho(
    -width / 2,
    width / 2,
    -height / 2,
    height / 2,
    1,
    4000
  );

  videoElement = document.getElementById("camera");

  startCamera();
}

// --------------------------------------------------
// CAMERA
// --------------------------------------------------

async function startCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera requires HTTPS or localhost.");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    });

    videoElement.srcObject = stream;

    await new Promise((resolve, reject) => {
      videoElement.onloadedmetadata = resolve;
      videoElement.onerror = reject;
    });

    await videoElement.play();

    cameraReady = true;
    setStatus("Camera active · Loading face tracking...");

    initializeFaceTracking();

  } catch (error) {
    console.error("Camera error:", error);

    if (error.name === "NotAllowedError") {
      setStatus("Camera blocked · Allow camera access in browser settings");
    } else if (error.name === "NotFoundError") {
      setStatus("No camera found");
    } else if (error.name === "NotReadableError") {
      setStatus("Camera is being used by another application");
    } else {
      setStatus("Camera error: " + error.message);
    }
  }
}

// --------------------------------------------------
// FACE TRACKING
// --------------------------------------------------

function initializeFaceTracking() {
  if (typeof FaceMesh === "undefined") {
    setStatus("Face tracking library failed to load");
    return;
  }

  faceMesh = new FaceMesh({
    locateFile: file =>
      "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/" + file
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
  });

  faceMesh.onResults(results => {
    if (
      results.multiFaceLandmarks &&
      results.multiFaceLandmarks.length > 0
    ) {
      faceData = results.multiFaceLandmarks[0];
      setStatus("Pixel glasses activated!");
    } else {
      faceData = null;
      setStatus("Move your face into the camera view");
    }

    sendingFrame = false;
  });
}

function setStatus(message) {
  const element = document.getElementById("status");
  if (element) element.textContent = message;
}

// --------------------------------------------------
// CAMERA COORDINATES
// --------------------------------------------------

function faceToScreen(x, y) {
  const vw = videoElement.videoWidth || 1280;
  const vh = videoElement.videoHeight || 720;

  const s = max(width / vw, height / vh);

  const renderedW = vw * s;
  const renderedH = vh * s;

  const offsetX = (width - renderedW) / 2;
  const offsetY = (height - renderedH) / 2;

  return {
    x: (1 - x) * renderedW + offsetX - width / 2,
    y: y * renderedH + offsetY - height / 2
  };
}

// --------------------------------------------------
// FACE UPDATE
// --------------------------------------------------

function updateFace() {
  const leftEye = faceData[33];
  const rightEye = faceData[263];

  const left = faceToScreen(leftEye.x, leftEye.y);
  const right = faceToScreen(rightEye.x, rightEye.y);

  const eyeDistance = dist(
    left.x, left.y,
    right.x, right.y
  );

  const eyeCenterX = (left.x + right.x) / 2;
  const eyeCenterY = (left.y + right.y) / 2;

  glasses.x = lerp(glasses.x, eyeCenterX, 0.32);
  glasses.y = lerp(glasses.y, eyeCenterY, 0.32);

  glasses.scale = lerp(
    glasses.scale,
    eyeDistance,
    0.25
  );

  glasses.roll = lerp(
    glasses.roll,
    atan2(
      right.y - left.y,
      right.x - left.x
    ),
    0.25
  );

  // Corrected horizontal head-turn direction.
  // The negative sign compensates for the mirrored webcam.
  const nose = faceData[1];
  const eyeMidX = (leftEye.x + rightEye.x) / 2;
  const eyeSpan = max(abs(rightEye.x - leftEye.x), 0.001);

  const yawEstimate = (eyeMidX - nose.x) / eyeSpan;

  glasses.yaw = lerp(
    glasses.yaw,
    constrain(-yawEstimate * 1.2, -0.55, 0.55),
    0.18
  );

  // Mouth opening.
  const top = faceData[13];
  const bottom = faceData[14];
  const leftMouth = faceData[61];
  const rightMouth = faceData[291];

  const topScreen = faceToScreen(top.x, top.y);
  const bottomScreen = faceToScreen(bottom.x, bottom.y);

  const leftScreen = faceToScreen(leftMouth.x, leftMouth.y);
  const rightScreen = faceToScreen(rightMouth.x, rightMouth.y);

  const mouthHeight = dist(
    topScreen.x, topScreen.y,
    bottomScreen.x, bottomScreen.y
  );

  const mouthWidth = dist(
    leftScreen.x, leftScreen.y,
    rightScreen.x, rightScreen.y
  );

  const ratio = mouthHeight / max(mouthWidth, 1);

  mouthOpen = lerp(
    mouthOpen,
    constrain(map(ratio, 0.12, 0.42, 0, 1), 0, 1),
    0.35
  );

  mouthPosition.x = (topScreen.x + bottomScreen.x) / 2;
  mouthPosition.y = (topScreen.y + bottomScreen.y) / 2;

  if (mouthOpen > 0.34) {
    createFire();
  }
}

// --------------------------------------------------
// MAIN DRAW
// --------------------------------------------------

function draw() {
  clear();

  if (
    cameraReady &&
    faceMesh &&
    videoElement.readyState >= 2 &&
    !sendingFrame
  ) {
    sendingFrame = true;

    faceMesh.send({
      image: videoElement
    }).catch(error => {
      console.error("Face tracking error:", error);
      sendingFrame = false;
    });
  }

  ambientLight(160, 160, 160);

  directionalLight(
    255, 255, 255,
    -0.5, -0.5, -1
  );

  if (faceData) {
    updateFace();
    drawGlasses();
    drawFire();
  }
}

// --------------------------------------------------
// GLASSES MODEL
// --------------------------------------------------

function drawGlasses() {
  push();

  translate(
    glasses.x,
    glasses.y,
    190
  );

  scale(glasses.scale);

  rotateZ(glasses.roll);
  rotateY(glasses.yaw);

  // Main continuous top bar.
  boxPart(
    0, -0.225, 0,
    1.88, 0.105, 0.105,
    [12, 12, 15]
  );

  drawLens(-1);
  drawLens(1);

  // Center bridge.
  boxPart(
    0, -0.12, 0.005,
    0.16, 0.17, 0.12,
    [10, 10, 13]
  );

  // Side hinges.
  boxPart(
    -0.91, -0.19, -0.01,
    0.12, 0.11, 0.13,
    [35, 35, 40]
  );

  boxPart(
    0.91, -0.19, -0.01,
    0.12, 0.11, 0.13,
    [35, 35, 40]
  );

  // Glasses arms / temples.
  drawTemple(-1);
  drawTemple(1);

  pop();
}

// --------------------------------------------------
// PIXEL LENS SHAPE
// --------------------------------------------------

function drawLens(side) {
  const cx = side * 0.48;
  const black = [9, 9, 12];

  boxPart(
    cx, -0.065, 0,
    0.77, 0.22, 0.10,
    black
  );

  boxPart(
    cx, 0.075, 0,
    0.68, 0.15, 0.10,
    black
  );

  boxPart(
    cx, 0.18, 0,
    0.54, 0.13, 0.10,
    black
  );

  boxPart(
    cx, 0.265, 0,
    0.43, 0.075, 0.10,
    black
  );

  boxPart(
    cx + side * 0.39,
    0.005, 0,
    0.10, 0.15, 0.10,
    black
  );

  boxPart(
    cx - side * 0.39,
    0.005, 0,
    0.10, 0.15, 0.10,
    black
  );

  // Three gray pixels arranged diagonally.
  const pixels = [
    [-0.23, -0.075],
    [-0.14, 0.015],
    [-0.05, 0.105]
  ];

  for (const p of pixels) {
    boxPart(
      cx + p[0],
      p[1],
      0.056,
      0.075,
      0.075,
      0.025,
      [205, 210, 220]
    );
  }
}

// --------------------------------------------------
// 3D GLASSES TEMPLES
// --------------------------------------------------

function drawTemple(side) {
  push();

  translate(side * 0.91, -0.19, -0.035);
  rotateY(side * -0.20);

  // Main arm.
  boxPart(
    side * 0.12,
    0.005,
    -0.22,
    0.13,
    0.09,
    0.52,
    [13, 13, 17]
  );

  // Curved ear end.
  boxPart(
    side * 0.16,
    0.035,
    -0.47,
    0.12,
    0.085,
    0.16,
    [25, 25, 30]
  );

  push();

  translate(side * 0.16, 0.035, -0.55);

  noStroke();
  ambientMaterial(20, 20, 25);
  sphere(0.055, 12, 10);

  pop();
  pop();
}

// --------------------------------------------------
// 3D BOX HELPER
// --------------------------------------------------

function boxPart(x, y, z, w, h, d, c) {
  push();

  translate(x, y, z);

  noStroke();
  ambientMaterial(c[0], c[1], c[2]);

  box(w, h, d);

  pop();
}

// --------------------------------------------------
// LONG BLUE FIRE
// --------------------------------------------------

function createFire() {
  if (millis() - lastFireTime < 25) return;

  lastFireTime = millis();

  for (let i = 0; i < 7; i++) {
    fireParticles.push({
      x: mouthPosition.x + random(-6, 6),
      y: mouthPosition.y + random(-5, 5),
      z: 215,

      vx: random(-2.5, 2.5),
      vy: random(-2.5, 2.5),
      vz: random(20, 29),

      size: random(13, 24),
      life: 1
    });
  }

  for (let i = 0; i < 3; i++) {
    sparks.push({
      x: mouthPosition.x,
      y: mouthPosition.y,
      z: 215,

      vx: random(-5, 5),
      vy: random(-5, 5),
      vz: random(20, 32),

      life: 1
    });
  }
}

// --------------------------------------------------
// DRAW BLUE FIRE
// --------------------------------------------------

function drawFire() {
  for (let i = fireParticles.length - 1; i >= 0; i--) {
    const p = fireParticles[i];

    p.x += p.vx;
    p.y += p.vy;
    p.z += p.vz;

    p.vx += random(-0.12, 0.12);
    p.vy += random(-0.12, 0.12);

    p.life -= 0.012;
    p.size *= 0.993;

    if (p.life <= 0 || p.z > 1250) {
      fireParticles.splice(i, 1);
      continue;
    }

    push();
    translate(p.x, p.y, p.z);
    noStroke();

    // Outer electric-blue flame.
    push();
    ambientMaterial(15, 45, 220);
    scale(0.8, 0.8, 3.4);
    sphere(p.size, 12, 10);
    pop();

    // Deep blue layer.
    push();
    translate(0, 0, 4);
    ambientMaterial(20, 100, 255);
    scale(0.65, 0.65, 2.8);
    sphere(p.size * 0.75, 12, 10);
    pop();

    // Cyan layer.
    push();
    translate(0, 0, 8);
    ambientMaterial(30, 205, 255);
    scale(0.48, 0.48, 2.3);
    sphere(p.size * 0.55, 12, 10);
    pop();

    // Bright center.
    push();
    translate(0, 0, 12);
    ambientMaterial(185, 245, 255);
    scale(0.25, 0.25, 1.7);
    sphere(p.size * 0.28, 10, 8);
    pop();

    pop();
  }

  // Blue sparks.
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];

    p.x += p.vx;
    p.y += p.vy;
    p.z += p.vz;

    p.life -= 0.022;

    if (p.life <= 0 || p.z > 1250) {
      sparks.splice(i, 1);
      continue;
    }

    push();
    translate(p.x, p.y, p.z);

    noStroke();
    ambientMaterial(80, 210, 255);
    sphere(3.5, 8, 6);

    pop();
  }

  if (fireParticles.length > 450) {
    fireParticles.splice(0, 60);
  }

  if (sparks.length > 200) {
    sparks.splice(0, 30);
  }
}

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  ortho(
    -width / 2,
    width / 2,
    -height / 2,
    height / 2,
    1,
    4000
  );

  camera(0, 0, 1000, 0, 0, 0, 0, 1, 0);
}
