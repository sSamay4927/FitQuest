const PIXEL_SIZE = 4;

const COLORS = {
    // Room Environment
    wall: '#1e1b24', // Dark room atmosphere
    baseboard: '#15131a', 
    floor: '#2a2220', // Dark wood/gym floor
    mat: '#c93b3b', // Exercise mat color

    // Character Palettes
    skin: '#fecf75', skinShadow: '#dca448',
    shirt: '#3b5dc9', shirtShadow: '#263e8a',
    pants: '#ffffff', pantsShadow: '#aaccdd',
    shoes: '#111111', shoesShadow: '#000000',
    hair: '#4a3022', band: '#c93b3b'
};

const Renderer = {
    ctx: null,
    width: 400,
    height: 290,
    offsetX: 100, // To center the 200px character in a 400px wide canvas

    setContext(context, width = 400, height = 290) {
        this.ctx = context;
        this.width = width;
        this.height = height;
        this.offsetX = (this.width - 200) / 2;
    },

    clear() {
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.width, this.height);
    },

    drawLimb(p1, p2, colorMain, colorShadow, thickness) {
        if (!this.ctx) return;
        const oX = this.offsetX;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        const steps = dist / (PIXEL_SIZE/2);
        
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = p1.x + oX + dx * t;
            const y = p1.y + dy * t;
            
            const px = Math.floor(x / PIXEL_SIZE) * PIXEL_SIZE;
            const py = Math.floor(y / PIXEL_SIZE) * PIXEL_SIZE;
            const size = thickness * PIXEL_SIZE;
            
            this.ctx.fillStyle = colorShadow;
            this.ctx.fillRect(px, py, size, size);
            
            this.ctx.fillStyle = colorMain;
            this.ctx.fillRect(px, py, size - PIXEL_SIZE, size - PIXEL_SIZE);
        }
    },

    drawHead(pose) {
        if (!this.ctx) return;
        const oX = this.offsetX;
        const cx = Math.floor((pose.nose.x + oX) / PIXEL_SIZE) * PIXEL_SIZE;
        const cy = Math.floor(pose.nose.y / PIXEL_SIZE) * PIXEL_SIZE;
        
        const rect = (x, y, w, h, c) => {
            this.ctx.fillStyle = c;
            this.ctx.fillRect(cx + x, cy + y, w, h);
        };

        rect(-6, 0, 12, 16, COLORS.skinShadow);
        rect(-10, -18, 24, 24, COLORS.skinShadow);
        rect(-12, -20, 22, 22, COLORS.skin);
        rect(-12, -24, 24, 8, COLORS.hair);
        rect(-16, -20, 4, 16, COLORS.hair);
        rect(10, -20, 4, 16, COLORS.hair);
        rect(-14, -16, 28, 4, COLORS.band);
        rect(-6, -8, 4, 4, '#000');
        rect(2, -8, 4, 4, '#000');
    },

    drawEnvironment() {
        if (!this.ctx) return;
        const w = this.width;
        
        // Wall
        this.ctx.fillStyle = COLORS.wall;
        this.ctx.fillRect(0, 0, w, 200);
        
        // Baseboard
        this.ctx.fillStyle = COLORS.baseboard;
        this.ctx.fillRect(0, 200, w, 15);
        
        // Floor
        this.ctx.fillStyle = COLORS.floor;
        this.ctx.fillRect(0, 215, w, 75);
        
        // Exercise Mat
        const centerX = w / 2;
        this.ctx.fillStyle = COLORS.mat;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX - 60, 230);
        this.ctx.lineTo(centerX + 60, 230);
        this.ctx.lineTo(centerX + 90, 280);
        this.ctx.lineTo(centerX - 90, 280);
        this.ctx.fill();

        // --- ROOM PROPS ---
        
        // Window on Left
        this.ctx.fillStyle = '#0f111a'; // Frame
        this.ctx.fillRect(30, 40, 90, 100);
        this.ctx.fillStyle = '#1b1f30'; // Glass panes
        this.ctx.fillRect(35, 45, 38, 43); // TL
        this.ctx.fillRect(77, 45, 38, 43); // TR
        this.ctx.fillRect(35, 92, 38, 43); // BL
        this.ctx.fillRect(77, 92, 38, 43); // BR
        
        // Stars & Moon through window
        this.ctx.fillStyle = '#fceea7'; 
        this.ctx.fillRect(45, 55, 12, 12); // Moon
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(90, 60, 4, 4);
        this.ctx.fillRect(100, 75, 4, 4);
        this.ctx.fillRect(50, 105, 4, 4);

        // Motivational Poster on Wall
        this.ctx.fillStyle = '#3a2b25'; // Frame
        this.ctx.fillRect(230, 40, 60, 80);
        this.ctx.fillStyle = '#e8d8c8'; // Paper
        this.ctx.fillRect(234, 44, 52, 72);
        this.ctx.fillStyle = '#c93b3b'; // Graphic
        this.ctx.fillRect(240, 50, 40, 30);
        this.ctx.fillStyle = '#888888'; // Text lines
        this.ctx.fillRect(240, 90, 40, 4);
        this.ctx.fillRect(240, 100, 30, 4);

        // Half cut bed on Right
        this.ctx.fillStyle = '#4a332a'; // Headboard wood
        this.ctx.fillRect(370, 110, 30, 140);
        
        this.ctx.fillStyle = '#35251e'; // Left leg of bed
        this.ctx.fillRect(310, 230, 10, 20); 

        this.ctx.fillStyle = '#302621'; // Side frame
        this.ctx.fillRect(310, 205, 90, 25);
        
        this.ctx.fillStyle = '#dcd7e0'; // Mattress thickness
        this.ctx.fillRect(310, 180, 80, 25);
        
        this.ctx.fillStyle = '#e5dee8'; // Pillow
        this.ctx.fillRect(350, 175, 40, 15);

        this.ctx.fillStyle = '#3b5dc9'; // Blanket draped over
        this.ctx.fillRect(310, 185, 55, 45); 
        this.ctx.fillStyle = '#263e8a'; // Blanket shading
        this.ctx.fillRect(345, 185, 20, 45);
    },

    renderFrame(pose) {
        this.clear();
        this.drawEnvironment();

        const oX = this.offsetX;

        // 1. BACK LAYER
        this.drawLimb(pose.r_hip, pose.r_knee, COLORS.pants, COLORS.pantsShadow, 3);
        this.drawLimb(pose.r_knee, pose.r_ank, COLORS.pants, COLORS.pantsShadow, 2.5);
        this.drawLimb(pose.r_sho, pose.r_elb, COLORS.skin, COLORS.skinShadow, 2);
        this.drawLimb(pose.r_elb, pose.r_wri, COLORS.skin, COLORS.skinShadow, 2);
        
        this.ctx.fillStyle = COLORS.shoesShadow;
        this.ctx.fillRect(pose.r_ank.x + oX - 6, pose.r_ank.y, 14, 8);

        // 2. CORE LAYER
        const topX = (pose.l_sho.x + pose.r_sho.x) / 2;
        const topY = (pose.l_sho.y + pose.r_sho.y) / 2;
        const botX = (pose.l_hip.x + pose.r_hip.x) / 2;
        const botY = (pose.l_hip.y + pose.r_hip.y) / 2;

        this.drawLimb({x:topX, y:topY}, {x:botX, y:botY}, COLORS.shirt, COLORS.shirtShadow, 6);
        this.drawLimb(pose.l_sho, pose.l_hip, COLORS.shirt, COLORS.shirtShadow, 4.5);
        this.drawLimb(pose.r_sho, pose.r_hip, COLORS.shirt, COLORS.shirtShadow, 4.5);
        this.drawLimb(pose.l_sho, pose.r_sho, COLORS.shirt, COLORS.shirtShadow, 4);
        this.drawLimb(pose.l_hip, pose.r_hip, COLORS.shirt, COLORS.shirtShadow, 4);

        // 3. FRONT LAYER
        this.drawLimb(pose.l_hip, pose.l_knee, COLORS.pants, COLORS.pantsShadow, 3);
        this.drawLimb(pose.l_knee, pose.l_ank, COLORS.pants, COLORS.pantsShadow, 2.5);
        this.drawLimb(pose.l_sho, pose.l_elb, COLORS.skin, COLORS.skinShadow, 2);
        this.drawLimb(pose.l_elb, pose.l_wri, COLORS.skin, COLORS.skinShadow, 2);
        
        this.ctx.fillStyle = COLORS.shoes;
        this.ctx.fillRect(pose.l_ank.x + oX - 6, pose.l_ank.y, 14, 8);

        const gloveSz = 10;
        this.ctx.fillStyle = '#cc0000';
        this.ctx.fillRect(pose.l_wri.x + oX - 4, pose.l_wri.y - 4, gloveSz, gloveSz);
        this.ctx.fillRect(pose.r_wri.x + oX - 4, pose.r_wri.y - 4, gloveSz, gloveSz);

        this.drawHead(pose);
    }
};

const Physics = {
    lerp(a, b, t) { return a + (b - a) * t; },

    getPose(keyframes, t) {
        let startKF = keyframes[0];
        let endKF = keyframes[keyframes.length - 1];

        for (let i = 0; i < keyframes.length - 1; i++) {
            if (t >= keyframes[i].t && t <= keyframes[i+1].t) {
                startKF = keyframes[i];
                endKF = keyframes[i+1];
                break;
            }
        }

        const range = endKF.t - startKF.t;
        const localT = (range === 0) ? 0 : (t - startKF.t) / range;

        const pose = {};
        Object.keys(startKF.pose).forEach(k => {
            pose[k] = {
                x: this.lerp(startKF.pose[k].x, endKF.pose[k].x, localT),
                y: this.lerp(startKF.pose[k].y, endKF.pose[k].y, localT)
            };
        });
        return pose;
    },

    calculateAngle(pose, rule) {
        const A = pose[rule.jointA];
        const B = pose[rule.jointB];
        const C = pose[rule.jointC];
        if(!A || !B || !C) return 0;

        const ba = { x: A.x - B.x, y: A.y - B.y };
        const bc = { x: C.x - B.x, y: C.y - B.y };
        
        const dot = ba.x * bc.x + ba.y * bc.y;
        const magBA = Math.sqrt(ba.x*ba.x + ba.y*ba.y);
        const magBC = Math.sqrt(bc.x*bc.x + bc.y*bc.y);
        
        if (magBA * magBC === 0) return 0;
        const angle = Math.acos(Math.max(-1, Math.min(1, dot / (magBA * magBC))));
        return angle * (180 / Math.PI);
    }
};

const Cartridges = {
    'squat': {
        name: 'SQUAT',
        duration: 2000,
        rules: { jointA:'l_hip', jointB:'l_knee', jointC:'l_ank', down: 100, up: 160 },
        keyframes: [
            { t: 0.0, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:120, y:110}, r_elb:{x:80, y:110}, l_wri:{x:125, y:140}, r_wri:{x:75, y:140}, l_hip:{x:110, y:150}, r_hip:{x:90, y:150}, l_knee:{x:110, y:210}, r_knee:{x:90, y:210}, l_ank:{x:110, y:270}, r_ank:{x:90, y:270} }},
            { t: 0.5, pose: { nose:{x:100, y:120}, l_sho:{x:115, y:135}, r_sho:{x:85, y:135}, l_elb:{x:130, y:155}, r_elb:{x:70, y:155}, l_wri:{x:120, y:150}, r_wri:{x:80, y:150}, l_hip:{x:115, y:190}, r_hip:{x:85, y:190}, l_knee:{x:130, y:215}, r_knee:{x:70, y:215}, l_ank:{x:110, y:270}, r_ank:{x:90, y:270} }},
            { t: 1.0, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:120, y:110}, r_elb:{x:80, y:110}, l_wri:{x:125, y:140}, r_wri:{x:75, y:140}, l_hip:{x:110, y:150}, r_hip:{x:90, y:150}, l_knee:{x:110, y:210}, r_knee:{x:90, y:210}, l_ank:{x:110, y:270}, r_ank:{x:90, y:270} }}
        ]
    },
    'toe_touch': {
        name: 'TOE TOUCH',
        duration: 2500,
        rules: { jointA:'l_sho', jointB:'l_hip', jointC:'l_knee', down: 110, up: 160 },
        keyframes: [
            { t: 0.0, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:120, y:110}, r_elb:{x:80, y:110}, l_wri:{x:125, y:140}, r_wri:{x:75, y:140}, l_hip:{x:110, y:150}, r_hip:{x:90, y:150}, l_knee:{x:110, y:210}, r_knee:{x:90, y:210}, l_ank:{x:110, y:270}, r_ank:{x:90, y:270} }},
            { t: 0.5, pose: { nose:{x:100, y:160}, l_sho:{x:115, y:150}, r_sho:{x:85, y:150}, l_elb:{x:115, y:210}, r_elb:{x:85, y:210}, l_wri:{x:115, y:270}, r_wri:{x:85, y:270}, l_hip:{x:110, y:150}, r_hip:{x:90, y:150}, l_knee:{x:110, y:210}, r_knee:{x:90, y:210}, l_ank:{x:110, y:270}, r_ank:{x:90, y:270} }},
            { t: 1.0, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:120, y:110}, r_elb:{x:80, y:110}, l_wri:{x:125, y:140}, r_wri:{x:75, y:140}, l_hip:{x:110, y:150}, r_hip:{x:90, y:150}, l_knee:{x:110, y:210}, r_knee:{x:90, y:210}, l_ank:{x:110, y:270}, r_ank:{x:90, y:270} }}
        ]
    },
    'jack': {
        name: 'JUMP JACK',
        duration: 1200,
        rules: { jointA:'l_hip', jointB:'l_sho', jointC:'l_elb', down: 80, up: 20 },
        keyframes: [
            { t: 0.0, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:120, y:110}, r_elb:{x:80, y:110}, l_wri:{x:125, y:140}, r_wri:{x:75, y:140}, l_hip:{x:105, y:150}, r_hip:{x:95, y:150}, l_knee:{x:105, y:210}, r_knee:{x:95, y:210}, l_ank:{x:105, y:270}, r_ank:{x:95, y:270} }},
            { t: 0.25, pose: { nose:{x:100, y:40}, l_sho:{x:115, y:55}, r_sho:{x:85, y:55}, l_elb:{x:130, y:80}, r_elb:{x:70, y:80}, l_wri:{x:140, y:60}, r_wri:{x:60, y:60}, l_hip:{x:105, y:130}, r_hip:{x:95, y:130}, l_knee:{x:120, y:180}, r_knee:{x:80, y:180}, l_ank:{x:130, y:220}, r_ank:{x:70, y:220} }},
            { t: 0.5, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:140, y:50}, r_elb:{x:60, y:50}, l_wri:{x:130, y:20}, r_wri:{x:70, y:20}, l_hip:{x:105, y:150}, r_hip:{x:95, y:150}, l_knee:{x:135, y:210}, r_knee:{x:65, y:210}, l_ank:{x:150, y:270}, r_ank:{x:50, y:270} }},
            { t: 0.75, pose: { nose:{x:100, y:40}, l_sho:{x:115, y:55}, r_sho:{x:85, y:55}, l_elb:{x:130, y:80}, r_elb:{x:70, y:80}, l_wri:{x:140, y:60}, r_wri:{x:60, y:60}, l_hip:{x:105, y:130}, r_hip:{x:95, y:130}, l_knee:{x:120, y:180}, r_knee:{x:80, y:180}, l_ank:{x:130, y:220}, r_ank:{x:70, y:220} }},
            { t: 1.0, pose: { nose:{x:100, y:60}, l_sho:{x:115, y:75}, r_sho:{x:85, y:75}, l_elb:{x:120, y:110}, r_elb:{x:80, y:110}, l_wri:{x:125, y:140}, r_wri:{x:75, y:140}, l_hip:{x:105, y:150}, r_hip:{x:95, y:150}, l_knee:{x:105, y:210}, r_knee:{x:95, y:210}, l_ank:{x:105, y:270}, r_ank:{x:95, y:270} }}
        ]
    }
};

const Engine = {
    isRunning: false,
    animationRef: null,
    currentKey: null,
    data: null,
    startTime: null,
    reps: 0,
    prevT: 0,
    sequence: ['squat', 'toe_touch', 'jack'],
    sequenceIndex: 0,

    init(canvas) {
        if (!canvas) return;
        Renderer.setContext(canvas.getContext('2d'), 400, 290);
        this.sequenceIndex = 0;
        this.load(this.sequence[this.sequenceIndex]);
        this.isRunning = true;
        this.startTime = performance.now();
        this.loop(this.startTime);
    },

    stop() {
        this.isRunning = false;
        if (this.animationRef) {
            cancelAnimationFrame(this.animationRef);
        }
    },

    load(key) {
        this.currentKey = key;
        this.data = Cartridges[key];
        this.startTime = performance.now();
        this.reps = 0;
        this.prevT = 0;
    },

    addRep() {
        this.reps++;
        if (this.reps >= 3) {
            // Move to next exercise
            this.sequenceIndex = (this.sequenceIndex + 1) % this.sequence.length;
            this.load(this.sequence[this.sequenceIndex]);
        }
    },

    loop(timestamp) {
        if (!this.isRunning || !this.data) return;

        if (!this.startTime) this.startTime = timestamp;
        const elapsed = (timestamp - this.startTime) % this.data.duration;
        const t = elapsed / this.data.duration;

        const pose = Physics.getPose(this.data.keyframes, t);
        Renderer.renderFrame(pose);

        // Flawlessly track reps visually relying purely on the timeline wrapping around
        if (this.prevT > 0.8 && t < 0.2) {
            this.addRep();
        }
        this.prevT = t;

        this.animationRef = requestAnimationFrame((ts) => this.loop(ts));
    }
};

export default Engine;
