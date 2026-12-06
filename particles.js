
/* =========================================
   LIVING PORTRAIT
   PAGE 07 - PARTICLE ENGINE
========================================= */


// =========================================
// PARTICLE CONFIGURATION
// =========================================

const CONFIG = {
    particleCount: 1800,

    particleSize: 1.5,

    connectionDistance: 32,

    movementSpeed: 0.045,

    baseColor: {
        r: 189,
        g: 140,
        b: 255
    },

    smileColor: {
        r: 80,
        g: 240,
        b: 220
    }
};


// =========================================
// PARTICLE STORAGE
// =========================================

let particles = [];

let canvasWidth = 0;

let canvasHeight = 0;

let currentSmile = 0;


// =========================================
// PARTICLE CLASS
// =========================================

class Particle {

    constructor(x, y) {

        this.x = x;
        this.y = y;

        this.originX = x;
        this.originY = y;

        this.vx = 0;
        this.vy = 0;

        this.size =
            Math.random() * CONFIG.particleSize + 0.5;

        this.opacity =
            Math.random() * 0.6 + 0.4;

        this.phase =
            Math.random() * Math.PI * 2;

    }


    update() {

        // Gentle floating movement
        this.phase += 0.015;

        const floatX = Math.sin(this.phase) * 0.25;

        const floatY = Math.cos(this.phase) * 0.25;


        // Move toward original position
        this.x += (
            this.originX + floatX - this.x
        ) * CONFIG.movementSpeed;

        this.y += (
            this.originY + floatY - this.y
        ) * CONFIG.movementSpeed;

    }


    draw(ctx, color) {

        ctx.beginPath();

        ctx.arc(
            this.x,
            this.y,
            this.size,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = `
            rgba(
                ${color.r},
                ${color.g},
                ${color.b},
                ${this.opacity}
            )
        `;

        ctx.shadowBlur = 8;

        ctx.shadowColor = `rgb(
            ${color.r},
            ${color.g},
            ${color.b}
        )`;

        ctx.fill();

        ctx.shadowBlur = 0;

    }

}



// =========================================
// GENERATE INITIAL PARTICLES
// =========================================

export function initializeParticles(width, height) {

    canvasWidth = width;

    canvasHeight = height;

    particles = [];


    for (
        let i = 0;
        i < CONFIG.particleCount;
        i++
    ) {

        // Initial scattered arrangement
        const angle = Math.random() * Math.PI * 2;

        const distance = Math.random() * Math.min(
            width,
            height
        ) * 0.4;


        const x =
            width / 2 + Math.cos(angle) * distance;

        const y =
            height / 2 + Math.sin(angle) * distance;


        particles.push(
            new Particle(x, y)
        );

    }


    console.log(
        `${particles.length} particles initialized.`
    );

}



// =========================================
// FACE LANDMARK RECONSTRUCTION
// =========================================

export function updateFaceParticles(landmarks) {

    if (!landmarks || landmarks.length === 0) {
        return;
    }


    const count = Math.min(
        particles.length,
        landmarks.length
    );


    for (let i = 0; i < count; i++) {

        const point = landmarks[i];

        // Convert normalized coordinates to canvas coordinates
        const targetX =
            (1 - point.x) * canvasWidth;

        const targetY =
            point.y * canvasHeight;


        particles[i].originX = targetX;

        particles[i].originY = targetY;

    }

}



// =========================================
// EXPRESSION REACTION
// =========================================

export function setSmileIntensity(score) {

    currentSmile = Math.max(
        0,
        Math.min(1, score)
    );

}



// =========================================
// PARTICLE COLOR
// =========================================

function getParticleColor() {

    const amount = currentSmile;

    return {

        r: Math.round(
            CONFIG.baseColor.r +
            (
                CONFIG.smileColor.r -
                CONFIG.baseColor.r
            ) * amount
        ),

        g: Math.round(
            CONFIG.baseColor.g +
            (
                CONFIG.smileColor.g -
                CONFIG.baseColor.g
            ) * amount
        ),

        b: Math.round(
            CONFIG.baseColor.b +
            (
                CONFIG.smileColor.b -
                CONFIG.baseColor.b
            ) * amount
        )

    };

}



// =========================================
// UPDATE PARTICLES
// =========================================

export function updateParticles(ctx, width, height) {

    const color = getParticleColor();


    for (const particle of particles) {

        particle.update();

        particle.draw(ctx, color);

    }

}



// =========================================
// PARTICLE CONNECTIONS
// =========================================

export function animateParticles(ctx) {

    const maxDistance =
        CONFIG.connectionDistance;

    const color = getParticleColor();


    // Limit connection checks for performance
    const connectionLimit = Math.min(
        particles.length,
        220
    );


    for (
        let i = 0;
        i < connectionLimit;
        i++
    ) {

        for (
            let j = i + 1;
            j < connectionLimit;
            j++
        ) {

            const a = particles[i];

            const b = particles[j];


            const dx = a.x - b.x;

            const dy = a.y - b.y;

            const distance = Math.sqrt(
                dx * dx + dy * dy
            );


            if (distance < maxDistance) {

                const opacity =
                    (1 - distance / maxDistance) * 0.16;


                ctx.beginPath();

                ctx.moveTo(a.x, a.y);

                ctx.lineTo(b.x, b.y);

                ctx.strokeStyle = `
                    rgba(
                        ${color.r},
                        ${color.g},
                        ${color.b},
                        ${opacity}
                    )
                `;

                ctx.lineWidth = 0.6;

                ctx.stroke();

            }

        }

    }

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

    currentSmile = 0;

}
