class ShootingGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.weaponCursor = document.getElementById('weaponCursor');
        this.weaponCtx = this.weaponCursor.getContext('2d');

        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;

        // Game state
        this.playerName = '';
        this.score = 0;
        this.roundScore = 0;
        this.totalScore = 0; // Total accumulated score across all rounds
        this.hits = 0;
        this.ammo = 10;
        this.maxAmmo = 10;
        this.isReloading = false;
        this.gameActive = true;

        // Round system
        this.currentRound = 1;
        this.targetsHitThisRound = 0;
        this.targetsPerRound = 10;
        this.maxPossibleScore = 100; // 10 targets × 10 points (headshot)
        this.goalScore = 30; // Start lower to ensure it's achievable

        // Target and visuals
        this.target = null;
        this.bulletHoles = [];
        this.cursorRecoil = 0;
        this.muzzleFlash = { active: false, timer: 0 };

        // Target movement
        this.targetVelocity = { x: 0, y: 0 };
        this.targetMovementBounds = null;

        // Background themes
        this.backgrounds = [
            { sky: '#87CEEB', ground: '#D2691E', name: 'Desert' },
            { sky: '#FFB347', ground: '#C19A6B', name: 'Sunset Canyon' },
            { sky: '#4A90E2', ground: '#8B7355', name: 'Blue Mesa' },
            { sky: '#FF6B6B', ground: '#A0522D', name: 'Red Rock' },
            { sky: '#9B59B6', ground: '#D2691E', name: 'Twilight Range' }
        ];

        this.setupAudio();
        this.setupEventListeners();
    }

    setupAudio() {
        // Create audio context
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // Background music element
        this.bgMusicElement = document.getElementById('bgMusic');
        this.bgMusicElement.volume = 0.4; // Background music volume
    }

    playGunshot() {
        // Resume audio context if suspended (browser autoplay policy)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const duration = 0.5;
        const sampleRate = this.audioContext.sampleRate;
        const buffer = this.audioContext.createBuffer(2, duration * sampleRate, sampleRate);

        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            for (let i = 0; i < buffer.length; i++) {
                const t = i / sampleRate;
                const envelope = Math.exp(-t * 10);

                // Create gunshot sound with multiple frequencies
                const noise = (Math.random() * 2 - 1) * envelope;
                const bass = Math.sin(2 * Math.PI * 60 * t) * envelope * 0.8;
                const mid = Math.sin(2 * Math.PI * 180 * t) * envelope * 0.4;
                const high = Math.sin(2 * Math.PI * 400 * t) * envelope * 0.2;

                data[i] = (noise * 0.5 + bass * 0.3 + mid * 0.15 + high * 0.05) * 2.5;
            }
        }

        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;

        // Create gain node for volume control
        const gainNode = this.audioContext.createGain();
        gainNode.gain.setValueAtTime(3.0, this.audioContext.currentTime); // Very loud

        // Create compressor for better sound
        const compressor = this.audioContext.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-10, this.audioContext.currentTime);
        compressor.knee.setValueAtTime(40, this.audioContext.currentTime);
        compressor.ratio.setValueAtTime(12, this.audioContext.currentTime);

        source.connect(gainNode);
        gainNode.connect(compressor);
        compressor.connect(this.audioContext.destination);

        source.start(0);
    }

    startGame() {
        this.playerName = document.getElementById('playerName').value.trim();
        if (!this.playerName) {
            alert('Please enter your name!');
            return;
        }

        // Resume audio context on user interaction
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        // Start background music
        this.bgMusicElement.play().catch(err => {
            console.log('Background music autoplay prevented:', err);
        });

        document.getElementById('nameScreen').style.display = 'none';
        document.body.classList.add('game-active'); // Hide cursor only during game
        document.getElementById('playerInfo').textContent = `Shooter: ${this.playerName}`;
        document.getElementById('goalScore').textContent = this.goalScore;
        this.updateRoundInfo();
        this.updateBulletsDisplay();
        this.spawnTarget();
        this.drawWeaponCursor();
        this.gameLoop();
    }

    drawWeaponCursor() {
        this.weaponCtx.clearRect(0, 0, 300, 300);

        const centerX = 150;
        const centerY = 150;
        const recoilOffset = this.cursorRecoil;

        this.weaponCtx.save();
        this.weaponCtx.translate(centerX, centerY - recoilOffset);

        // Outer accuracy circle (radio de precisión)
        this.weaponCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        this.weaponCtx.lineWidth = 2;
        this.weaponCtx.beginPath();
        this.weaponCtx.arc(0, 0, 30, 0, Math.PI * 2);
        this.weaponCtx.stroke();

        // Inner circle
        this.weaponCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        this.weaponCtx.lineWidth = 1.5;
        this.weaponCtx.beginPath();
        this.weaponCtx.arc(0, 0, 15, 0, Math.PI * 2);
        this.weaponCtx.stroke();

        // Crosshair lines (cruz de mira)
        this.weaponCtx.strokeStyle = '#00FF00'; // Green crosshair
        this.weaponCtx.lineWidth = 2;
        this.weaponCtx.shadowColor = '#000000';
        this.weaponCtx.shadowBlur = 4;

        // Top line
        this.weaponCtx.beginPath();
        this.weaponCtx.moveTo(0, -25);
        this.weaponCtx.lineTo(0, -10);
        this.weaponCtx.stroke();

        // Bottom line
        this.weaponCtx.beginPath();
        this.weaponCtx.moveTo(0, 25);
        this.weaponCtx.lineTo(0, 10);
        this.weaponCtx.stroke();

        // Left line
        this.weaponCtx.beginPath();
        this.weaponCtx.moveTo(-25, 0);
        this.weaponCtx.lineTo(-10, 0);
        this.weaponCtx.stroke();

        // Right line
        this.weaponCtx.beginPath();
        this.weaponCtx.moveTo(25, 0);
        this.weaponCtx.lineTo(10, 0);
        this.weaponCtx.stroke();

        // Center dot (punto central rojo)
        this.weaponCtx.shadowBlur = 0;
        this.weaponCtx.fillStyle = '#FF0000';
        this.weaponCtx.beginPath();
        this.weaponCtx.arc(0, 0, 3, 0, Math.PI * 2);
        this.weaponCtx.fill();

        // White outline for center dot
        this.weaponCtx.strokeStyle = '#FFFFFF';
        this.weaponCtx.lineWidth = 1;
        this.weaponCtx.beginPath();
        this.weaponCtx.arc(0, 0, 3, 0, Math.PI * 2);
        this.weaponCtx.stroke();

        // Muzzle flash when shooting (very subtle, just at the bottom)
        if (this.muzzleFlash.active && this.muzzleFlash.timer > 3) {
            this.weaponCtx.save();
            this.weaponCtx.globalAlpha = 0.7;

            // Outer flash
            this.weaponCtx.fillStyle = '#FFA500';
            this.weaponCtx.beginPath();
            this.weaponCtx.arc(0, 5, 12, 0, Math.PI * 2);
            this.weaponCtx.fill();

            // Middle flash
            this.weaponCtx.fillStyle = '#FFFF00';
            this.weaponCtx.beginPath();
            this.weaponCtx.arc(0, 5, 7, 0, Math.PI * 2);
            this.weaponCtx.fill();

            // Inner flash
            this.weaponCtx.fillStyle = '#FFFFFF';
            this.weaponCtx.beginPath();
            this.weaponCtx.arc(0, 5, 3, 0, Math.PI * 2);
            this.weaponCtx.fill();

            this.weaponCtx.restore();
        }

        this.weaponCtx.restore();
    }

    spawnTarget() {
        // Increasing difficulty: target gets smaller and farther each round
        // Round 1: radius 120 (small, far away)
        // Round 2+: gets progressively smaller

        const baseRadius = 120;
        const reductionPerRound = 10;
        const minRadius = 50;

        const radius = Math.max(minRadius, baseRadius - (this.currentRound - 1) * reductionPerRound);

        const x = this.canvas.width / 2;
        const y = this.canvas.height * 0.30; // Further away

        this.target = {
            x: x,
            y: y,
            radius: radius,
            hitZones: {} // Will be populated by drawTargets
        };

        // Setup movement for all rounds
        // Round 1: slow and smooth movement
        // Rounds 2+: progressively much faster
        let baseSpeed;
        if (this.currentRound === 1) {
            baseSpeed = 0.8; // Slow for first round
        } else {
            baseSpeed = 1.5 + (this.currentRound - 2) * 1.2; // Increases dramatically from round 2 onwards
        }

        // Random initial direction
        const angle = Math.random() * Math.PI * 2;
        this.targetVelocity = {
            x: Math.cos(angle) * baseSpeed,
            y: Math.sin(angle) * baseSpeed * 0.5 // Less vertical movement
        };

        // Define movement bounds (stay within visible area)
        const margin = radius * 2;
        this.targetMovementBounds = {
            minX: margin + 100,
            maxX: this.canvas.width - margin - 100,
            minY: this.canvas.height * 0.15,
            maxY: this.canvas.height * 0.5
        };

        console.log(`Round ${this.currentRound}: Target radius = ${radius}px, Speed = ${Math.sqrt(this.targetVelocity.x**2 + this.targetVelocity.y**2).toFixed(2)}`);
    }

    drawBackground() {
        const bgIndex = (this.currentRound - 1) % this.backgrounds.length;
        const bg = this.backgrounds[bgIndex];

        // Sky gradient
        const skyGradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.6);
        skyGradient.addColorStop(0, bg.sky);
        skyGradient.addColorStop(1, this.adjustColor(bg.sky, -20));
        this.ctx.fillStyle = skyGradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height * 0.6);

        // Ground
        this.ctx.fillStyle = bg.ground;
        this.ctx.fillRect(0, this.canvas.height * 0.6, this.canvas.width, this.canvas.height * 0.4);

        // Cacti
        const cactusOffset = (this.currentRound - 1) * 50;
        this.drawCactus(100 + (cactusOffset % 200), this.canvas.height * 0.55, 40);
        this.drawCactus(this.canvas.width - 150 - (cactusOffset % 150), this.canvas.height * 0.58, 35);

        // Sun/Moon
        if (this.currentRound % 2 === 0) {
            this.ctx.fillStyle = '#F0F0F0';
            this.ctx.beginPath();
            this.ctx.arc(this.canvas.width - 100, 80, 35, 0, Math.PI * 2);
            this.ctx.fill();
        } else {
            this.ctx.fillStyle = '#FFD700';
            this.ctx.beginPath();
            this.ctx.arc(this.canvas.width - 100, 80, 40, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    adjustColor(hex, amount) {
        const num = parseInt(hex.replace('#', ''), 16);
        const r = Math.max(0, Math.min(255, (num >> 16) + amount));
        const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amount));
        const b = Math.max(0, Math.min(255, (num & 0x0000FF) + amount));
        return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
    }

    drawCactus(x, y, size) {
        this.ctx.fillStyle = '#2F4F2F';
        this.ctx.fillRect(x, y, size, size * 2);
        this.ctx.fillRect(x - size * 0.6, y + size * 0.5, size * 0.6, size);
        this.ctx.fillRect(x - size * 0.6, y + size * 0.5, size * 0.4, size * 0.7);
        this.ctx.fillRect(x + size, y + size * 0.8, size * 0.6, size * 0.8);
        this.ctx.fillRect(x + size * 0.6, y + size * 0.8, size * 0.4, size * 0.6);
    }

    drawTargets() {
        if (!this.target) return;

        const x = this.target.x;
        const y = this.target.y;
        const scale = this.target.radius / 60; // Base scale on radius

        // Determine silhouette color based on round
        const silhouetteColors = [
            '#2C3E50', // Dark blue-gray (rounds 1-2)
            '#34495E', // Medium blue-gray (rounds 3-4)
            '#1C2833', // Very dark (rounds 5-6)
            '#17202A', // Almost black (rounds 7-8)
            '#0B0C10'  // Black (rounds 9-10)
        ];
        const colorIndex = Math.min(Math.floor((this.currentRound - 1) / 2), silhouetteColors.length - 1);
        const silhouetteColor = silhouetteColors[colorIndex];

        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.scale(scale, scale);

        // Draw human silhouette
        this.ctx.fillStyle = silhouetteColor;
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 2;

        // Head (circle)
        this.ctx.beginPath();
        this.ctx.arc(0, -50, 15, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();

        // Torso (rectangle)
        this.ctx.fillRect(-20, -35, 40, 50);
        this.ctx.strokeRect(-20, -35, 40, 50);

        // Arms
        this.ctx.fillRect(-35, -30, 15, 40); // Left arm
        this.ctx.strokeRect(-35, -30, 15, 40);
        this.ctx.fillRect(20, -30, 15, 40);  // Right arm
        this.ctx.strokeRect(20, -30, 15, 40);

        // Legs
        this.ctx.fillRect(-18, 15, 16, 45);  // Left leg
        this.ctx.strokeRect(-18, 15, 16, 45);
        this.ctx.fillRect(2, 15, 16, 45);    // Right leg
        this.ctx.strokeRect(2, 15, 16, 45);

        // Scoring zones with visible point numbers
        this.ctx.font = 'bold 16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 3;

        // Head zone - 10 points
        this.ctx.strokeText('10', 0, -50);
        this.ctx.fillText('10', 0, -50);

        // Chest zone - 6 points
        this.ctx.strokeText('6', 0, -22);
        this.ctx.fillText('6', 0, -22);

        // Torso lower - 4 points
        this.ctx.strokeText('4', 0, 3);
        this.ctx.fillText('4', 0, 3);

        // Left arm - 2 points
        this.ctx.strokeText('2', -27, -10);
        this.ctx.fillText('2', -27, -10);

        // Right arm - 2 points
        this.ctx.strokeText('2', 27, -10);
        this.ctx.fillText('2', 27, -10);

        // Left leg - 2 points
        this.ctx.strokeText('2', -10, 35);
        this.ctx.fillText('2', -10, 35);

        // Right leg - 2 points
        this.ctx.strokeText('2', 10, 35);
        this.ctx.fillText('2', 10, 35);

        this.ctx.restore();

        // Store hit zones for scoring
        this.target.hitZones = {
            head: { x: x, y: y - 50 * scale, radius: 15 * scale, points: 10 },
            chest: { x: x, y: y - 22.5 * scale, width: 40 * scale, height: 25 * scale, points: 6 },
            torso: { x: x, y: y + 2.5 * scale, width: 40 * scale, height: 25 * scale, points: 4 },
            limbs: { x: x, y: y, totalHeight: 95 * scale, totalWidth: 70 * scale, points: 2 },
            outer: { x: x, y: y, totalHeight: 110 * scale, totalWidth: 80 * scale, points: 1 }
        };
    }

    drawBulletHoles() {
        // Draw bullet holes AFTER target (on top of everything)
        this.bulletHoles.forEach((hole, index) => {
            const age = Date.now() - hole.timestamp;
            const maxAge = 500; // Animation duration

            if (age < maxAge) {
                // Animate bullet hole appearance
                const progress = age / maxAge;
                const size = 6 * progress;

                // Impact flash - brief yellow flash on impact
                if (age < 150) {
                    this.ctx.save();
                    this.ctx.globalAlpha = 1 - (age / 150);

                    // Yellow flash
                    this.ctx.fillStyle = '#FFD700';
                    this.ctx.beginPath();
                    this.ctx.arc(hole.x, hole.y, 15 * (1 - progress * 0.5), 0, Math.PI * 2);
                    this.ctx.fill();

                    this.ctx.restore();
                }

                // Simple black bullet hole (no white rings)
                this.ctx.fillStyle = '#000000';
                this.ctx.beginPath();
                this.ctx.arc(hole.x, hole.y, size + 2, 0, Math.PI * 2);
                this.ctx.fill();

                // Darker center
                this.ctx.fillStyle = '#0a0a0a';
                this.ctx.beginPath();
                this.ctx.arc(hole.x, hole.y, size, 0, Math.PI * 2);
                this.ctx.fill();

                // Black cracks radiating outward
                this.ctx.strokeStyle = '#000000';
                this.ctx.lineWidth = 3;
                this.ctx.shadowColor = '#000000';
                this.ctx.shadowBlur = 2;

                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI / 4) * i + hole.rotation;
                    const crackLength = 15 * progress;
                    this.ctx.beginPath();
                    this.ctx.moveTo(hole.x, hole.y);
                    this.ctx.lineTo(hole.x + Math.cos(angle) * crackLength, hole.y + Math.sin(angle) * crackLength);
                    this.ctx.stroke();
                }

                this.ctx.shadowBlur = 0;
            } else {
                // Static bullet hole after animation - WHITE for maximum visibility

                // White outer ring
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.beginPath();
                this.ctx.arc(hole.x, hole.y, 9, 0, Math.PI * 2);
                this.ctx.fill();

                // Gray middle
                this.ctx.fillStyle = '#888888';
                this.ctx.beginPath();
                this.ctx.arc(hole.x, hole.y, 7, 0, Math.PI * 2);
                this.ctx.fill();

                // Black center
                this.ctx.fillStyle = '#000000';
                this.ctx.beginPath();
                this.ctx.arc(hole.x, hole.y, 6, 0, Math.PI * 2);
                this.ctx.fill();

                // White cracks with black shadow for contrast
                this.ctx.strokeStyle = '#FFFFFF';
                this.ctx.lineWidth = 3;
                this.ctx.shadowColor = '#000000';
                this.ctx.shadowBlur = 2;

                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI / 4) * i + hole.rotation;
                    this.ctx.beginPath();
                    this.ctx.moveTo(hole.x, hole.y);
                    this.ctx.lineTo(hole.x + Math.cos(angle) * 15, hole.y + Math.sin(angle) * 15);
                    this.ctx.stroke();
                }

                this.ctx.shadowBlur = 0;
            }
        });
    }

    shoot(x, y) {
        if (!this.gameActive) return;

        if (this.ammo <= 0) {
            // No more bullets - check if goal reached
            if (this.roundScore < this.goalScore) {
                this.gameOver();
            }
            return;
        }

        this.ammo--;
        this.targetsHitThisRound++; // Count every shot as a target used
        this.updateBulletsDisplay();
        this.updateRoundInfo();
        this.cursorRecoil = 20;
        this.muzzleFlash.active = true;
        this.muzzleFlash.timer = 5;

        // Play gunshot
        this.playGunshot();

        if (this.target) {
            // Calculate score based on silhouette hit zones
            let hitPoints = 0;
            const zones = this.target.hitZones;

            // Check from highest points to lowest (most specific to least specific)

            // Check head (10 points) - HIGHEST PRIORITY
            const headDist = Math.sqrt(Math.pow(x - zones.head.x, 2) + Math.pow(y - zones.head.y, 2));
            if (headDist <= zones.head.radius) {
                hitPoints = 10;
                console.log(`HEAD HIT! Distance: ${headDist.toFixed(2)}, Radius: ${zones.head.radius.toFixed(2)}`);
            }
            // Check chest (6 points)
            else if (x >= zones.chest.x - zones.chest.width / 2 &&
                     x <= zones.chest.x + zones.chest.width / 2 &&
                     y >= zones.chest.y - zones.chest.height / 2 &&
                     y <= zones.chest.y + zones.chest.height / 2) {
                hitPoints = 6;
                console.log(`CHEST HIT!`);
            }
            // Check torso (4 points)
            else if (x >= zones.torso.x - zones.torso.width / 2 &&
                     x <= zones.torso.x + zones.torso.width / 2 &&
                     y >= zones.torso.y - zones.torso.height / 2 &&
                     y <= zones.torso.y + zones.torso.height / 2) {
                hitPoints = 4;
                console.log(`TORSO HIT!`);
            }
            // Check if hit is within the silhouette bounds (arms/legs = 2 points)
            else {
                const targetCenterX = zones.limbs.x;
                const targetCenterY = zones.limbs.y;
                const scale = zones.head.radius / 15; // Recalculate scale

                // Check arms
                const leftArmHit = x >= targetCenterX - 35 * scale && x <= targetCenterX - 20 * scale &&
                                   y >= targetCenterY - 30 * scale && y <= targetCenterY + 10 * scale;
                const rightArmHit = x >= targetCenterX + 20 * scale && x <= targetCenterX + 35 * scale &&
                                    y >= targetCenterY - 30 * scale && y <= targetCenterY + 10 * scale;

                // Check legs
                const leftLegHit = x >= targetCenterX - 18 * scale && x <= targetCenterX - 2 * scale &&
                                   y >= targetCenterY + 15 * scale && y <= targetCenterY + 60 * scale;
                const rightLegHit = x >= targetCenterX + 2 * scale && x <= targetCenterX + 18 * scale &&
                                    y >= targetCenterY + 15 * scale && y <= targetCenterY + 60 * scale;

                if (leftArmHit || rightArmHit || leftLegHit || rightLegHit) {
                    hitPoints = 2;
                    console.log(`LIMB HIT!`);
                }
            }

            console.log(`Shot at (${x.toFixed(0)}, ${y.toFixed(0)}), Hit Points: ${hitPoints}`);

            if (hitPoints > 0) {
                // HIT - add score and show marker
                this.score += hitPoints;
                this.roundScore += hitPoints;
                this.hits++;

                document.getElementById('score').textContent = `Score: ${this.score}`;
                document.getElementById('hits').textContent = `Hits: ${this.hits}`;

                this.createHitMarker(x, y, hitPoints);
            } else {
                // MISS - show bullet hole mark
                this.bulletHoles.push({
                    x: x,
                    y: y,
                    rotation: Math.random() * Math.PI * 2,
                    timestamp: Date.now()
                });
            }

            // Check game state after every shot
            // Check if goal reached - round complete!
            if (this.roundScore >= this.goalScore) {
                this.checkRoundComplete();
            }
            // Check if ran out of targets/bullets without reaching goal - game over!
            else if (this.targetsHitThisRound >= this.targetsPerRound || this.ammo <= 0) {
                this.gameOver();
            }
        }
    }

    createHitMarker(x, y, points) {
        const marker = { x, y, points, alpha: 1, timer: 40 };

        const animate = () => {
            if (marker.timer > 0) {
                marker.timer--;
                marker.alpha -= 0.025;
                requestAnimationFrame(animate);
            }
        };
        animate();

        const drawMarker = () => {
            if (marker.timer > 0) {
                this.ctx.save();
                this.ctx.globalAlpha = marker.alpha;
                this.ctx.fillStyle = '#FFD700';
                this.ctx.font = 'bold 36px Arial';
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = 3;
                this.ctx.strokeText(`+${points}`, marker.x + 20, marker.y - 20);
                this.ctx.fillText(`+${points}`, marker.x + 20, marker.y - 20);
                this.ctx.restore();
                requestAnimationFrame(drawMarker);
            }
        };
        drawMarker();
    }

    updateRoundInfo() {
        document.getElementById('currentRound').textContent = this.currentRound;
        document.getElementById('targetsLeft').textContent = this.targetsPerRound - this.targetsHitThisRound;
    }

    checkRoundComplete() {
        if (this.roundScore >= this.goalScore) {
            // Round passed! Show success message
            this.bulletHoles = [];

            // Add round score to total accumulated score
            this.totalScore += this.roundScore;

            this.showSuccessMessage();

            setTimeout(() => {
                this.currentRound++;

                // Check if reached round 10 - game won!
                if (this.currentRound > 10) {
                    this.gameWon();
                    return;
                }

                this.targetsHitThisRound = 0;
                this.roundScore = 0;
                this.score = 0; // Reset round score
                this.hits = 0; // Reset hits counter

                // Reload ammo for new round
                this.ammo = this.maxAmmo;
                this.updateBulletsDisplay();
                document.getElementById('hits').textContent = `Hits: 0`;

                // Calculate goal: increases by 8 points per round but never exceeds max possible
                // Round 1: 30, Round 2: 38, Round 3: 46, ..., Round 9: 94 (< 100)
                const calculatedGoal = 30 + (this.currentRound - 1) * 8;
                this.goalScore = Math.min(calculatedGoal, this.maxPossibleScore - 5); // Keep 5 points margin

                document.getElementById('goalScore').textContent = this.goalScore;
                document.getElementById('score').textContent = `Score: 0`;
                this.updateRoundInfo();
                this.spawnTarget();
            }, 2500);
        } else {
            this.gameOver();
        }
    }

    showSuccessMessage() {
        const messages = [
            "🎯 AMAZING SHOT!",
            "🔥 YOU ARE THE BEST!",
            "⭐ PERFECT ROUND!",
            "💪 OUTSTANDING!",
            "🏆 INCREDIBLE SHOOTING!",
            "🎖️ EXPERT MARKSMAN!",
            "✨ SUPERB ACCURACY!",
            "🌟 BRILLIANT PERFORMANCE!",
            "🚀 UNSTOPPABLE!",
            "👑 CHAMPION SHOOTER!"
        ];

        const randomMessage = messages[Math.floor(Math.random() * messages.length)];

        // Create success message element
        const successDiv = document.createElement('div');
        successDiv.id = 'successMessage';
        successDiv.textContent = randomMessage;
        successDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0);
            font-size: 4em;
            color: #FFD700;
            background: rgba(139, 69, 19, 0.95);
            padding: 40px 80px;
            border-radius: 20px;
            border: 5px solid #FFD700;
            text-shadow: 3px 3px 6px rgba(0,0,0,0.8);
            z-index: 500;
            font-weight: bold;
            text-align: center;
            animation: successPop 2.5s ease-out;
        `;

        // Add animation CSS if not exists
        if (!document.getElementById('successAnimation')) {
            const style = document.createElement('style');
            style.id = 'successAnimation';
            style.textContent = `
                @keyframes successPop {
                    0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
                    10% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
                    20% { transform: translate(-50%, -50%) scale(1); }
                    80% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(0.8); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(successDiv);

        // Remove message after animation
        setTimeout(() => {
            if (successDiv && successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, 2500);
    }

    gameOver() {
        this.gameActive = false;

        // Add current round score to total if any
        this.totalScore += this.roundScore;

        document.getElementById('finalRound').textContent = `You reached Round ${this.currentRound}`;
        document.getElementById('finalScore').textContent = `Total Score: ${this.totalScore} points`;
        document.getElementById('gameOver').style.display = 'block';
    }

    gameWon() {
        this.gameActive = false;

        // Add final round score to total
        this.totalScore += this.roundScore;

        document.getElementById('gameOver').querySelector('h2').textContent = '🏆 YOU WON! 🏆';
        document.getElementById('finalRound').textContent = `Completed all 10 rounds!`;
        document.getElementById('finalScore').textContent = `Total Score: ${this.totalScore} points - CHAMPION!`;
        document.getElementById('gameOver').style.display = 'block';
    }


    updateBulletsDisplay() {
        const bullets = document.querySelectorAll('.bullet');
        bullets.forEach((bullet, index) => {
            if (index >= this.ammo) {
                bullet.classList.add('used');
            } else {
                bullet.classList.remove('used');
            }
        });
    }

    updateTargetPosition() {
        if (!this.target) return;

        // Update position
        this.target.x += this.targetVelocity.x;
        this.target.y += this.targetVelocity.y;

        // Bounce off boundaries
        if (this.target.x <= this.targetMovementBounds.minX ||
            this.target.x >= this.targetMovementBounds.maxX) {
            this.targetVelocity.x *= -1;
            // Keep within bounds
            this.target.x = Math.max(this.targetMovementBounds.minX,
                                     Math.min(this.targetMovementBounds.maxX, this.target.x));
        }

        if (this.target.y <= this.targetMovementBounds.minY ||
            this.target.y >= this.targetMovementBounds.maxY) {
            this.targetVelocity.y *= -1;
            // Keep within bounds
            this.target.y = Math.max(this.targetMovementBounds.minY,
                                     Math.min(this.targetMovementBounds.maxY, this.target.y));
        }
    }

    gameLoop() {
        if (!this.gameActive) return;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.updateTargetPosition(); // Update target movement

        this.drawBackground();
        this.drawTargets();
        this.drawBulletHoles(); // Draw bullet holes OVER the target

        if (this.muzzleFlash.timer > 0) {
            this.muzzleFlash.timer--;
        } else {
            this.muzzleFlash.active = false;
        }

        if (this.cursorRecoil > 0) {
            this.cursorRecoil -= 2;
        }

        this.drawWeaponCursor();

        requestAnimationFrame(() => this.gameLoop());
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => {
            this.shoot(e.clientX, e.clientY);
        });


        document.addEventListener('mousemove', (e) => {
            this.weaponCursor.style.left = e.clientX + 'px';
            this.weaponCursor.style.top = e.clientY + 'px';
        });

        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        });
    }
}

// Initialize game
const game = new ShootingGame();
