
let video;
let bodyPose;
let poses = [];

let smoothPoints = {};
let modelReady = false;

async function setup() {
  createCanvas(640, 480);

  // Create webcam input (hidden)
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // Load MoveNet asynchronously
  bodyPose = ml5.bodyPose();

  await bodyPose.ready;

  // Start pose detection
  bodyPose.detectStart(video, gotPoses);

  modelReady = true;
}

function draw() {
  // Background
  background(25, 22, 48);

  // Decorative stars
  noStroke();

  for (let x = 15; x < width; x += 35) {
    for (let y = 15; y < height; y += 35) {
      fill(110, 100, 180, 70);
      circle(x, y, 3);
    }
  }

  // Title
  fill(255);
  textSize(16);
  text("MY DIGITAL CREATURE ✨", 20, 30);

  // Loading message
  if (!modelReady) {
    fill(220);
    textSize(14);
    text("Loading your digital creature...", 20, 60);
    return;
  }

  // Wait for body detection
  if (poses.length === 0) {
    fill(220);
    textSize(14);
    text("Waiting for your body...", 20, 60);
    return;
  }

  let kp = poses[0].keypoints;

  // Get body landmarks
  let points = {
    nose: getPoint(kp, 0),

    ls: getPoint(kp, 5),
    rs: getPoint(kp, 6),

    le: getPoint(kp, 7),
    re: getPoint(kp, 8),

    lw: getPoint(kp, 9),
    rw: getPoint(kp, 10),

    lh: getPoint(kp, 11),
    rh: getPoint(kp, 12),

    lk: getPoint(kp, 13),
    rk: getPoint(kp, 14),

    la: getPoint(kp, 15),
    ra: getPoint(kp, 16)
  };

  // Smooth movement
  for (let name in points) {
    let p = points[name];

    if (p) {
      if (!smoothPoints[name]) {
        smoothPoints[name] = createVector(p.x, p.y);
      } else {
        smoothPoints[name].x = lerp(
          smoothPoints[name].x,
          p.x,
          0.35
        );

        smoothPoints[name].y = lerp(
          smoothPoints[name].y,
          p.y,
          0.35
        );
      }

      points[name] = smoothPoints[name];
    }
  }

  // Draw legs
  drawLimb(points.lh, points.lk, 23, color(255, 170, 100));
  drawLimb(points.lk, points.la, 17, color(255, 210, 130));

  drawLimb(points.rh, points.rk, 23, color(255, 170, 100));
  drawLimb(points.rk, points.ra, 17, color(255, 210, 130));

  // Draw arms
  drawLimb(points.ls, points.le, 19, color(70, 220, 255));
  drawLimb(points.le, points.lw, 15, color(70, 220, 255));

  drawLimb(points.rs, points.re, 19, color(70, 220, 255));
  drawLimb(points.re, points.rw, 15, color(70, 220, 255));

  // Draw torso and head
  if (points.ls && points.rs) {
    let shoulder = midpoint(points.ls, points.rs);

    let hip = points.lh && points.rh
      ? midpoint(points.lh, points.rh)
      : createVector(shoulder.x, shoulder.y + 100);

    let bodyLength = dist(
      shoulder.x,
      shoulder.y,
      hip.x,
      hip.y
    );

    let bodyWidth = dist(
      points.ls.x,
      points.ls.y,
      points.rs.x,
      points.rs.y
    );

    let bodyAngle = atan2(
      hip.y - shoulder.y,
      hip.x - shoulder.x
    );

    // Artificial torso
    push();

    translate(shoulder.x, shoulder.y);
    rotate(bodyAngle - HALF_PI);

    noStroke();

    fill(135, 95, 255);
    ellipse(
      0,
      bodyLength / 2,
      bodyWidth * 0.95,
      bodyLength * 0.85
    );

    // Belly
    fill(190, 155, 255);
    ellipse(
      0,
      bodyLength / 2,
      bodyWidth * 0.55,
      bodyLength * 0.55
    );

    // Belly button
    fill(255, 220, 100);
    circle(0, bodyLength / 2, 12);

    pop();

    // Head
    let headSize = constrain(bodyWidth * 0.65, 35, 90);

    let headX = points.nose
      ? points.nose.x
      : shoulder.x;

    let headY = points.nose
      ? points.nose.y - headSize * 0.3
      : shoulder.y - headSize * 0.85;

    let bounce = sin(frameCount * 0.08) * 3;

    push();

    translate(headX, headY + bounce);

    // Ears
    noStroke();
    fill(255, 170, 140);

    circle(-headSize * 0.48, 0, headSize * 0.3);
    circle(headSize * 0.48, 0, headSize * 0.3);

    // Face
    fill(255, 195, 155);
    circle(0, 0, headSize);

    // Eyes
    fill(40, 30, 65);

    circle(-headSize * 0.2, -headSize * 0.04, 6);
    circle(headSize * 0.2, -headSize * 0.04, 6);

    // Smile
    noFill();
    stroke(90, 45, 65);
    strokeWeight(2);

    arc(
      0,
      headSize * 0.08,
      headSize * 0.3,
      headSize * 0.2,
      0,
      PI
    );

    // Blush
    noStroke();
    fill(255, 100, 140, 150);

    circle(-headSize * 0.32, headSize * 0.13, 9);
    circle(headSize * 0.32, headSize * 0.13, 9);

    pop();
  }

  // Draw colorful joints
  let joints = [
    points.ls, points.rs,
    points.le, points.re,
    points.lw, points.rw,
    points.lh, points.rh,
    points.lk, points.rk,
    points.la, points.ra
  ];

  for (let p of joints) {
    if (p) {
      noStroke();

      fill(255, 220, 100);
      circle(p.x, p.y, 15);

      fill(255);
      circle(p.x, p.y, 5);
    }
  }
}


// Get a reliable body landmark
function getPoint(keypoints, index) {
  let p = keypoints[index];

  if (!p) return null;

  let confidence = p.confidence ?? p.score ?? 0;

  if (confidence < 0.1) return null;

  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
    return null;
  }

  return createVector(p.x, p.y);
}


// Draw artificial limbs
function drawLimb(a, b, thickness, col) {
  if (!a || !b) return;

  stroke(col);
  strokeWeight(thickness);
  strokeCap(ROUND);

  line(a.x, a.y, b.x, b.y);

  noStroke();
  fill(col);

  circle(a.x, a.y, thickness);
  circle(b.x, b.y, thickness);
}


// Find midpoint between two points
function midpoint(a, b) {
  return createVector(
    (a.x + b.x) / 2,
    (a.y + b.y) / 2
  );
}


// Receive pose detection results
function gotPoses(results) {
  poses = results;
}
