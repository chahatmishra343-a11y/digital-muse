/* =========================================
   LIVING PORTRAIT
   PAGE 07 - PARTICLE ENGINE
========================================= */


// =========================================
// PARTICLE CONFIGURATION
// =========================================

const CONFIG = {
    particleCount: 1800,

    baseSize: 1.35,

    movementSpeed: 0.14,

    smileEaseSpeed: 0.07,

    // Neutral luminous violet palette
    baseColor: {
        r: 189,
        g: 140,
        b: 255
    },

    // Mid-smile warm magenta-violet transition
    midSmileColor: {
        r: 235,
        g: 145,
        b: 245
    },

    // Full-smile luminous turquoise palette
    smileColor: {
        r: 80,
        g: 240,
        b: 220
    }
};


// =========================================
// MEDIAPIPE FACE MESH ANATOMICAL INDICES
// =========================================

const FACE_PATHS = {
    // Outer jawline & forehead silhouette
    silhouette: [
        10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
        397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
        172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10
    ],

    // Left & right eyebrows
    leftEyebrow: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46],
    rightEyebrow: [300, 293, 334, 296, 336, 285, 295, 282, 283, 276],

    // Left & right eye contours
    leftEye: [
        33, 246, 161, 160, 159, 158, 157, 173,
        133, 155, 154, 153, 145, 144, 163, 7, 33
    ],
    rightEye: [
        263, 466, 388, 387, 386, 385, 384, 398,
        362, 382, 381, 380, 374, 373, 390, 249, 263
    ],

    // Nose bridge, tip & nostrils
    noseBridge: [168, 6, 197, 195, 5, 4, 1, 19, 94, 2],
    noseBase: [98, 97, 2, 326, 327],

    // Outer & inner lips
    outerLips: [
        61, 185, 40, 39, 37, 0, 267, 269, 270, 409,
        291, 375, 321, 405, 314, 17, 84, 181, 91, 146, 61
    ],
    innerLips: [
        78, 191, 80, 81, 82, 13, 312, 311, 310, 415,
        308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 78
    ],

    // Cheekbone & facial structure flow lines
    leftCheekFlow: [234, 116, 117, 118, 101, 36, 205, 206, 216, 212, 170],
    rightCheekFlow: [454, 345, 346, 347, 330, 266, 425, 426, 436, 432, 395],
    foreheadArc: [127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356]
};

// Triangular surface patches [a, b, c] for dense interior skin distribution
const FACE_TRIANGLES = [
    // Forehead
    [10, 109, 151], [10, 338, 151], [109, 67, 108], [338, 297, 337],
    [151, 108, 9], [151, 337, 9], [67, 103, 105], [297, 332, 334],
    [103, 54, 70], [332, 284, 300], [108, 105, 66], [337, 334, 296],
    [9, 107, 168], [9, 336, 168],

    // Left cheek & temple
    [127, 234, 116], [234, 93, 116], [116, 117, 50], [117, 118, 101],
    [93, 132, 187], [132, 58, 213], [58, 172, 138], [187, 205, 207],
    [101, 36, 205], [205, 206, 216], [207, 212, 138],

    // Right cheek & temple
    [356, 454, 345], [454, 323, 345], [345, 346, 280], [346, 347, 330],
    [323, 361, 411], [361, 288, 433], [288, 397, 367], [411, 425, 427],
    [330, 266, 425], [425, 426, 436], [427, 432, 367],

    // Nose sides & philtrum
    [168, 6, 122], [168, 6, 351], [6, 195, 114], [6, 195, 343],
    [195, 4, 48], [195, 4, 278], [2, 98, 164], [2, 327, 164],
    [164, 0, 39], [164, 0, 269],

    // Chin & lower jaw
    [17, 84, 18], [17, 314, 18], [18, 175, 200], [175, 152, 148],
    [175, 152, 377], [148, 176, 149], [377, 400, 378], [84, 181, 170],
    [314, 405, 395]
];


// =========================================
// PARTICLE STORAGE & STATE
// =========================================

let particles = [];

let samplePlan = [];

let constellationPairs = [];

let canvasWidth = 0;

let canvasHeight = 0;

let currentSmile = 0;

let targetSmile = 0;

let hasActiveFace = false;

let isMirrored = true;


// =========================================
// PARTICLE CLASS
// =========================================

class Particle {

    constructor(x, y, tier = "fill") {

        this.x = x;
        this.y = y;

        this.idleX = x;
        this.idleY = y;

        this.originX = x;
        this.originY = y;

        this.tier = tier;

        // Feature particles (eyes, lips, brows, contours) are slightly crisper
        const isFeature = tier === "feature";
        const isHalo = tier === "halo";

        this.size = isFeature
            ? CONFIG.baseSize * (0.9 + Math.random() * 0.55)
            : isHalo
                ? CONFIG.baseSize * (0.6 + Math.random() * 0.7)
                : CONFIG.baseSize * (0.65 + Math.random() * 0.5);

        this.opacity = isFeature
            ? 0.72 + Math.random() * 0.28
            : isHalo
                ? 0.22 + Math.random() * 0.35
                : 0.42 + Math.random() * 0.45;

        this.phase = Math.random() * Math.PI * 2;
        this.phaseSpeed = 0.012 + Math.random() * 0.016;
        this.floatRadius = isFeature ? 0.25 : isHalo ? 1.8 : 0.45;
        this.ease = isFeature
            ? CONFIG.movementSpeed * 1.35
            : isHalo
                ? CONFIG.movementSpeed * 0.55
                : CONFIG.movementSpeed;

    }


    update(active) {

        this.phase += this.phaseSpeed;

        const targetX = active ? this.originX : this.idleX;
        const targetY = active ? this.originY : this.idleY;

        const floatX = Math.cos(this.phase) * this.floatRadius;
        const floatY = Math.sin(this.phase * 1.15) * this.floatRadius;

        this.x += (targetX + floatX - this.x) * this.ease;
        this.y += (targetY + floatY - this.y) * this.ease;

    }

}


// =========================================
// BUILD DETERMINISTIC FACE SAMPLING PLAN
// =========================================

function buildFaceSamplePlan(totalCount) {

    const plan = [];
    const pairs = [];

    // Helper: sample evenly along a polyline of landmark indices
    const addPolyline = (indices, count, tier, connectNeighbors = false) => {

        if (indices.length < 2 || count <= 0) return;

        const segments = indices.length - 1;
        let prevParticleIndex = -1;

        for (let i = 0; i < count; i++) {

            const tGlobal = count === 1 ? 0 : i / (count - 1);
            const scaled = tGlobal * segments;
            const segIdx = Math.min(Math.floor(scaled), segments - 1);
            const localT = scaled - segIdx;

            const idx = plan.length;

            plan.push({
                type: "edge",
                a: indices[segIdx],
                b: indices[segIdx + 1],
                t: localT,
                tier,
                jitterX: (Math.random() - 0.5) * 0.0025,
                jitterY: (Math.random() - 0.5) * 0.0025
            });

            if (connectNeighbors && prevParticleIndex !== -1) {
                pairs.push([prevParticleIndex, idx]);
            }

            prevParticleIndex = idx;

        }

    };

    // 1. Primary facial features (~620 particles)
    addPolyline(FACE_PATHS.silhouette, 150, "feature", true);
    addPolyline(FACE_PATHS.leftEyebrow, 42, "feature", true);
    addPolyline(FACE_PATHS.rightEyebrow, 42, "feature", true);
    addPolyline(FACE_PATHS.leftEye, 64, "feature", true);
    addPolyline(FACE_PATHS.rightEye, 64, "feature", true);
    addPolyline(FACE_PATHS.noseBridge, 44, "feature", true);
    addPolyline(FACE_PATHS.noseBase, 24, "feature", true);
    addPolyline(FACE_PATHS.outerLips, 96, "feature", true);
    addPolyline(FACE_PATHS.innerLips, 74, "feature", true);

    // Iris focal clusters (if iris landmarks 468 / 473 exist, fallback to eye centers)
    for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16;
        plan.push({
            type: "iris",
            center: 468,
            fallbackA: 33,
            fallbackB: 133,
            offsetX: Math.cos(angle) * 0.006,
            offsetY: Math.sin(angle) * 0.006,
            tier: "feature"
        });
        plan.push({
            type: "iris",
            center: 473,
            fallbackA: 362,
            fallbackB: 263,
            offsetX: Math.cos(angle) * 0.006,
            offsetY: Math.sin(angle) * 0.006,
            tier: "feature"
        });
    }

    // 2. Structural contour flow lines (~210 particles)
    addPolyline(FACE_PATHS.leftCheekFlow, 70, "structure", true);
    addPolyline(FACE_PATHS.rightCheekFlow, 70, "structure", true);
    addPolyline(FACE_PATHS.foreheadArc, 70, "structure", true);

    // 3. Ambient aura halo around silhouette (~160 particles)
    const haloCount = 160;
    for (let i = 0; i < haloCount; i++) {
        const silIdx = FACE_PATHS.silhouette[
            Math.floor(Math.random() * FACE_PATHS.silhouette.length)
        ];
        const radialScale = 1.04 + Math.random() * 0.16;
        plan.push({
            type: "halo",
            a: silIdx,
            radialScale,
            jitterX: (Math.random() - 0.5) * 0.02,
            jitterY: (Math.random() - 0.5) * 0.02,
            tier: "halo"
        });
    }

    // 4. Fill remaining particles across triangular skin surface patches
    while (plan.length < totalCount) {

        const tri = FACE_TRIANGLES[
            Math.floor(Math.random() * FACE_TRIANGLES.length)
        ];

        // Uniform random barycentric coordinates inside triangle
        let r1 = Math.random();
        let r2 = Math.random();
        if (r1 + r2 > 1) {
            r1 = 1 - r1;
            r2 = 1 - r2;
        }
        const w0 = 1 - r1 - r2;
        const w1 = r1;
        const w2 = r2;

        plan.push({
            type: "triangle",
            a: tri[0],
            b: tri[1],
            c: tri[2],
            w0,
            w1,
            w2,
            tier: "fill",
            jitterX: (Math.random() - 0.5) * 0.004,
            jitterY: (Math.random() - 0.5) * 0.004
        });

    }

    samplePlan = plan.slice(0, totalCount);
    constellationPairs = pairs;

}


// =========================================
// GENERATE INITIAL PARTICLES
// =========================================

export function initializeParticles(width, height) {

    canvasWidth = width;
    canvasHeight = height;

    buildFaceSamplePlan(CONFIG.particleCount);

    particles = [];

    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) * 0.38;

    for (let i = 0; i < samplePlan.length; i++) {

        const angle = Math.random() * Math.PI * 2;
        const distance = Math.pow(Math.random(), 0.65) * maxRadius;

        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;

        particles.push(
            new Particle(x, y, samplePlan[i].tier)
        );

    }

    console.log(`${particles.length} particles initialized.`);

}


// =========================================
// RESIZE WITHOUT SCATTERING ACTIVE PORTRAIT
// =========================================

export function resizeParticleField(width, height) {

    if (width <= 0 || height <= 0) return;

    if (particles.length === 0) {
        initializeParticles(width, height);
        return;
    }

    const scaleX = canvasWidth > 0 ? width / canvasWidth : 1;
    const scaleY = canvasHeight > 0 ? height / canvasHeight : 1;

    canvasWidth = width;
    canvasHeight = height;

    for (const p of particles) {
        p.x *= scaleX;
        p.y *= scaleY;
        p.idleX *= scaleX;
        p.idleY *= scaleY;
        p.originX *= scaleX;
        p.originY *= scaleY;
    }

}


// =========================================
// MIRROR MODE CONTROL (FRONT VS REAR CAMERA)
// =========================================

export function setMirrorMode(mirrored) {

    isMirrored = Boolean(mirrored);

}


// =========================================
// FACE LANDMARK RECONSTRUCTION
// =========================================

export function updateFaceParticles(landmarks) {

    if (!landmarks || landmarks.length < 468) {
        hasActiveFace = false;
        return;
    }

    if (particles.length === 0 || samplePlan.length === 0) {
        return;
    }

    hasActiveFace = true;

    // Nose tip acts as the centroid reference for subtle outer aura expansion
    const noseCenter = landmarks[1] || landmarks[4];

    const mapX = (normX) =>
        (isMirrored ? (1 - normX) : normX) * canvasWidth;

    const mapY = (normY) =>
        normY * canvasHeight;

    const count = Math.min(particles.length, samplePlan.length);

    for (let i = 0; i < count; i++) {

        const spec = samplePlan[i];
        let normX = 0.5;
        let normY = 0.5;

        if (spec.type === "edge") {

            const pA = landmarks[spec.a];
            const pB = landmarks[spec.b];

            if (pA && pB) {
                normX = pA.x + (pB.x - pA.x) * spec.t + spec.jitterX;
                normY = pA.y + (pB.y - pA.y) * spec.t + spec.jitterY;
            }

        } else if (spec.type === "triangle") {

            const pA = landmarks[spec.a];
            const pB = landmarks[spec.b];
            const pC = landmarks[spec.c];

            if (pA && pB && pC) {
                normX =
                    pA.x * spec.w0 +
                    pB.x * spec.w1 +
                    pC.x * spec.w2 +
                    spec.jitterX;

                normY =
                    pA.y * spec.w0 +
                    pB.y * spec.w1 +
                    pC.y * spec.w2 +
                    spec.jitterY;
            }

        } else if (spec.type === "iris") {

            const iris = landmarks[spec.center];

            if (iris) {
                normX = iris.x + spec.offsetX;
                normY = iris.y + spec.offsetY;
            } else {
                const cA = landmarks[spec.fallbackA];
                const cB = landmarks[spec.fallbackB];
                if (cA && cB) {
                    normX = (cA.x + cB.x) * 0.5 + spec.offsetX;
                    normY = (cA.y + cB.y) * 0.5 + spec.offsetY;
                }
            }

        } else if (spec.type === "halo") {

            const edgePt = landmarks[spec.a];

            if (edgePt && noseCenter) {
                normX =
                    noseCenter.x +
                    (edgePt.x - noseCenter.x) * spec.radialScale +
                    spec.jitterX;
                normY =
                    noseCenter.y +
                    (edgePt.y - noseCenter.y) * spec.radialScale +
                    spec.jitterY;
            }

        }

        particles[i].originX = mapX(normX);
        particles[i].originY = mapY(normY);

    }

}


// =========================================
// EXPRESSION REACTION (SMOOTH SMILE TRANSITION)
// =========================================

export function setSmileIntensity(score) {

    targetSmile = Math.max(0, Math.min(1, Number(score) || 0));

}


// =========================================
// PARTICLE COLOR INTERPOLATION
// =========================================

function lerpChannel(a, b, t) {
    return Math.round(a + (b - a) * t);
}

function getParticleColor() {

    const amount = currentSmile;

    // Two-stage gradient: Violet -> Warm Rose-Violet -> Luminous Turquoise
    if (amount < 0.5) {
        const t = amount * 2;
        return {
            r: lerpChannel(CONFIG.baseColor.r, CONFIG.midSmileColor.r, t),
            g: lerpChannel(CONFIG.baseColor.g, CONFIG.midSmileColor.g, t),
            b: lerpChannel(CONFIG.baseColor.b, CONFIG.midSmileColor.b, t)
        };
    }

    const t = (amount - 0.5) * 2;
    return {
        r: lerpChannel(CONFIG.midSmileColor.r, CONFIG.smileColor.r, t),
        g: lerpChannel(CONFIG.midSmileColor.g, CONFIG.smileColor.g, t),
        b: lerpChannel(CONFIG.midSmileColor.b, CONFIG.smileColor.b, t)
    };

}


// =========================================
// UPDATE & RENDER PARTICLES (MOBILE OPTIMIZED)
// =========================================

export function updateParticles(ctx, width, height) {

    if (
        width &&
        height &&
        (Math.abs(width - canvasWidth) > 1 || Math.abs(height - canvasHeight) > 1)
    ) {
        resizeParticleField(width, height);
    }

    // Smoothly ease currentSmile toward targetSmile
    currentSmile += (targetSmile - currentSmile) * CONFIG.smileEaseSpeed;

    const color = getParticleColor();
    const rgb = `${color.r}, ${color.g}, ${color.b}`;

    ctx.save();

    // Use additive blending so overlapping stardust particles glow naturally
    ctx.globalCompositeOperation = "lighter";

    // Pass 1: Soft outer glow halos for feature & highlight particles
    ctx.fillStyle = `rgba(${rgb}, 0.14)`;
    ctx.beginPath();

    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.update(hasActiveFace);

        if (p.tier === "feature" || p.opacity > 0.72) {
            const glowRadius = p.size * 2.6;
            ctx.moveTo(p.x + glowRadius, p.y);
            ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        }
    }

    ctx.fill();

    // Pass 2: Crisp glowing particle cores grouped into 3 alpha tiers
    const alphaTiers = [0.35, 0.65, 0.95];

    for (let tierIdx = 0; tierIdx < alphaTiers.length; tierIdx++) {

        ctx.fillStyle = `rgba(${rgb}, ${alphaTiers[tierIdx]})`;
        ctx.beginPath();

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];

            const bucket =
                p.opacity < 0.48 ? 0 :
                    p.opacity < 0.76 ? 1 : 2;

            if (bucket === tierIdx) {
                ctx.moveTo(p.x + p.size, p.y);
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            }
        }

        ctx.fill();

    }

    ctx.restore();

}


// =========================================
// PARTICLE CONSTELLATION FILAMENTS
// =========================================

export function animateParticles(ctx) {

    if (!hasActiveFace || constellationPairs.length === 0) {
        return;
    }

    const color = getParticleColor();
    const lineAlpha = 0.14 + currentSmile * 0.08;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${lineAlpha})`;
    ctx.lineWidth = 0.65;

    ctx.beginPath();

    for (let i = 0; i < constellationPairs.length; i++) {
        const [idxA, idxB] = constellationPairs[i];
        const a = particles[idxA];
        const b = particles[idxB];

        if (!a || !b) continue;

        const dx = a.x - b.x;
        const dy = a.y - b.y;

        // Guard against stretched lines across open gaps
        if (dx * dx + dy * dy < 1800) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
        }
    }

    ctx.stroke();
    ctx.restore();

}


// =========================================
// PARTICLE INFORMATION
// =========================================

export function getParticleCount() {

    return particles.length;

}


// =========================================
// RESET PARTICLES
// =========================================

export function resetParticles() {

    particles = [];
    samplePlan = [];
    constellationPairs = [];
    currentSmile = 0;
    targetSmile = 0;
    hasActiveFace = false;

}
