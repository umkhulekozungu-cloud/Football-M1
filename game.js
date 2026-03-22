'use strict';

export const TEAMS = [
    { name: 'Kaizer Chiefs', primary: '#ffd700', secondary: '#000000', rating: 4, locked: false, cost: 0, abbr: 'KZC' },
    { name: 'Orlando Pirates', primary: '#000000', secondary: '#ffffff', rating: 4, locked: false, cost: 0, abbr: 'ORL' },
    { name: 'Mamelodi Sundowns', primary: '#ffff00', secondary: '#008000', rating: 5, locked: false, cost: 0, abbr: 'MSD' },
    { name: 'SuperSport United', primary: '#0000ff', secondary: '#ffffff', rating: 3, locked: false, cost: 0, abbr: 'SSU' },
    { name: 'Cape Town City', primary: '#00bfff', secondary: '#ffffff', rating: 3, locked: true, cost: 50, abbr: 'CTC' },
    { name: 'Stellenbosch FC', primary: '#800000', secondary: '#ffffff', rating: 3, locked: true, cost: 50, abbr: 'STB' },
    { name: 'Brazil', primary: '#ffff00', secondary: '#008000', rating: 5, locked: true, cost: 80, abbr: 'BRA' },
    { name: 'Argentina', primary: '#75aadb', secondary: '#ffffff', rating: 5, locked: true, cost: 80, abbr: 'ARG' },
    { name: 'France', primary: '#002395', secondary: '#ffffff', rating: 5, locked: true, cost: 80, abbr: 'FRA' },
    { name: 'Germany', primary: '#ffffff', secondary: '#000000', rating: 4, locked: true, cost: 50, abbr: 'GER' },
    { name: 'South Africa', primary: '#ffff00', secondary: '#008000', rating: 3, locked: true, cost: 50, abbr: 'RSA' },
    { name: 'England', primary: '#ffffff', secondary: '#ce1126', rating: 4, locked: true, cost: 50, abbr: 'ENG' },
    { name: 'Spain', primary: '#aa151b', secondary: '#f1bf00', rating: 4, locked: true, cost: 50, abbr: 'ESP' },
    { name: 'Italy', primary: '#0000ff', secondary: '#ffffff', rating: 4, locked: true, cost: 50, abbr: 'ITA' },
    { name: 'Portugal', primary: '#ff0000', secondary: '#008000', rating: 4, locked: true, cost: 50, abbr: 'POR' },
    { name: 'Nigeria', primary: '#008751', secondary: '#ffffff', rating: 3, locked: true, cost: 50, abbr: 'NGA' },
    { name: 'Egypt', primary: '#ce1126', secondary: '#ffffff', rating: 3, locked: true, cost: 50, abbr: 'EGY' },
    { name: 'Morocco', primary: '#c1272d', secondary: '#006233', rating: 4, locked: true, cost: 50, abbr: 'MAR' }
];

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = 'MENU';
        this.teams = { p1: null, p2: null };
        this.mode = '1P';
        this.timer = 180;
        this.score = [0, 0];
        this.ball = { x: 0, y: 0, vx: 0, vy: 0, radius: 8, trail: [] };
        this.players = [];
        this.controlledPlayer = null;
        this.keys = {};
        this.lastTime = 0;
        this.pitch = { w: 0, h: 0, padding: 40 };
        this.stats = { shots: [0, 0], possession: [50, 50] };
        
        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        requestAnimationFrame((t) => this.loop(t));
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.pitch.w = this.canvas.width - this.pitch.padding * 2;
        this.pitch.h = this.canvas.height - this.pitch.padding * 2;
    }

    startMatch(team1, team2, mode) {
        this.teams.p1 = team1;
        this.teams.p2 = team2;
        this.mode = mode;
        this.score = [0, 0];
        this.timer = parseInt(localStorage.getItem('footballsa_match_time') || 180);
        this.resetPositions();
        this.state = 'PLAYING';
        document.getElementById('controls').classList.remove('hidden');
    }

    resetPositions() {
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height / 2;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.trail = [];

        this.players = [];
        // P1 Team (Left)
        const p1Colors = this.teams.p1;
        this.addPlayer(this.canvas.width * 0.1, this.canvas.height / 2, p1Colors, 1, true); // GK
        this.addPlayer(this.canvas.width * 0.3, this.canvas.height * 0.3, p1Colors, 1);
        this.addPlayer(this.canvas.width * 0.3, this.canvas.height * 0.7, p1Colors, 1);
        this.addPlayer(this.canvas.width * 0.45, this.canvas.height / 2, p1Colors, 1);

        // P2 Team (Right)
        const p2Colors = this.teams.p2;
        this.addPlayer(this.canvas.width * 0.9, this.canvas.height / 2, p2Colors, 2, true); // GK
        this.addPlayer(this.canvas.width * 0.7, this.canvas.height * 0.3, p2Colors, 2);
        this.addPlayer(this.canvas.width * 0.7, this.canvas.height * 0.7, p2Colors, 2);
        this.addPlayer(this.canvas.width * 0.55, this.canvas.height / 2, p2Colors, 2);

        this.controlledPlayer = this.players[3]; // Forward
    }

    addPlayer(x, y, team, side, isGK = false) {
        this.players.push({
            x, y, team, side, isGK,
            radius: 14,
            speed: 3,
            vx: 0, vy: 0,
            number: Math.floor(Math.random() * 20) + 1
        });
    }

    loop(time) {
        const dt = (time - this.lastTime) / 16.67;
        this.lastTime = time;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        if (this.state !== 'PLAYING') return;

        // Timer
        this.timer -= (1/60) * dt;
        if (this.timer <= 0) {
            this.timer = 0;
            this.state = 'GAMEOVER';
            window.ui.showGameOver(this.score[0], this.score[1], this.teams.p1, this.teams.p2);
        }

        // Ball Physics
        this.ball.x += this.ball.vx * dt;
        this.ball.y += this.ball.vy * dt;
        this.ball.vx *= 0.98;
        this.ball.vy *= 0.98;

        // Ball Trail
        this.ball.trail.push({x: this.ball.x, y: this.ball.y});
        if (this.ball.trail.length > 10) this.ball.trail.shift();

        // Pitch Bounds
        const p = this.pitch.padding;
        if (this.ball.x < p || this.ball.x > this.canvas.width - p) {
            // Goal Check
            const goalY1 = this.canvas.height / 2 - 60;
            const goalY2 = this.canvas.height / 2 + 60;
            if (this.ball.y > goalY1 && this.ball.y < goalY2) {
                this.goalScored(this.ball.x < p ? 2 : 1);
            } else {
                this.ball.vx *= -0.8;
                this.ball.x = this.ball.x < p ? p : this.canvas.width - p;
            }
        }
        if (this.ball.y < p || this.ball.y > this.canvas.height - p) {
            this.ball.vy *= -0.8;
            this.ball.y = this.ball.y < p ? p : this.canvas.height - p;
        }

        // Player Movement
        this.handleInput(dt);
        if (this.mode === '1P') this.updateAI(dt);

        this.players.forEach(player => {
            player.x += player.vx * dt;
            player.y += player.vy * dt;
            player.vx *= 0.8;
            player.vy *= 0.8;

            // Collision with Ball
            const dx = this.ball.x - player.x;
            const dy = this.ball.y - player.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < player.radius + this.ball.radius) {
                const angle = Math.atan2(dy, dx);
                const force = 2;
                this.ball.vx = Math.cos(angle) * (Math.abs(player.vx) + force);
                this.ball.vy = Math.sin(angle) * (Math.abs(player.vy) + force);
                
                // Auto switch control in 1P mode
                if (this.mode === '1P' && player.side === 1) {
                    this.controlledPlayer = player;
                }
            }
        });
    }

    handleInput(dt) {
        if (!this.controlledPlayer) return;
        const p = this.controlledPlayer;
        const speed = p.speed;

        if (this.keys['ArrowUp'] || this.keys['ctrl-up']) p.vy = -speed;
        if (this.keys['ArrowDown'] || this.keys['ctrl-down']) p.vy = speed;
        if (this.keys['ArrowLeft'] || this.keys['ctrl-left']) p.vx = -speed;
        if (this.keys['ArrowRight'] || this.keys['ctrl-right']) p.vx = speed;

        if (this.keys['Space'] || this.keys['ctrl-shoot']) {
            this.shoot(p);
            delete this.keys['Space'];
            delete this.keys['ctrl-shoot'];
        }
    }

    shoot(player) {
        const dx = (player.side === 1 ? this.canvas.width : 0) - player.x;
        const dy = this.canvas.height / 2 - player.y;
        const angle = Math.atan2(dy, dx);
        this.ball.vx = Math.cos(angle) * 12;
        this.ball.vy = Math.sin(angle) * 12;
        this.stats.shots[player.side - 1]++;
    }

    updateAI(dt) {
        this.players.forEach(p => {
            if (p.side === 2) { // AI Team
                const dx = this.ball.x - p.x;
                const dy = this.ball.y - p.y;
                const dist = Math.sqrt(dx*dx + dy*dy);

                if (p.isGK) {
                    p.y += (this.ball.y - p.y) * 0.1;
                    p.y = Math.max(this.canvas.height/2 - 60, Math.min(this.canvas.height/2 + 60, p.y));
                } else if (dist < 300) {
                    p.vx = (dx / dist) * p.speed * 0.8;
                    p.vy = (dy / dist) * p.speed * 0.8;
                    
                    if (dist < 30) this.shoot(p);
                }
            }
        });
    }

    goalScored(side) {
        this.score[side - 1]++;
        this.state = 'GOAL';
        const team = side === 1 ? this.teams.p1 : this.teams.p2;
        window.ui.showGoalCelebration(team.name, team.primary);
        setTimeout(() => {
            if (this.state === 'GOAL') {
                this.resetPositions();
                this.state = 'PLAYING';
            }
        }, 2000);
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawPitch();
        this.drawBall();
        this.drawPlayers();
        this.drawHUD();
    }

    drawPitch() {
        const ctx = this.ctx;
        const p = this.pitch.padding;
        
        // Grass
        ctx.fillStyle = '#2d8a2d';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Lines
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(p, p, this.pitch.w, this.pitch.h);
        
        // Centre Circle
        ctx.beginPath();
        ctx.arc(this.canvas.width/2, this.canvas.height/2, 60, 0, Math.PI*2);
        ctx.stroke();
        
        // Centre Line
        ctx.beginPath();
        ctx.moveTo(this.canvas.width/2, p);
        ctx.lineTo(this.canvas.width/2, this.canvas.height - p);
        ctx.stroke();

        // Goals
        ctx.fillStyle = 'white';
        ctx.fillRect(p - 10, this.canvas.height/2 - 60, 10, 120);
        ctx.fillRect(this.canvas.width - p, this.canvas.height/2 - 60, 10, 120);
    }

    drawBall() {
        const ctx = this.ctx;
        
        // Trail
        this.ball.trail.forEach((pos, i) => {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, this.ball.radius * (i/10), 0, Math.PI*2);
            ctx.fillStyle = `rgba(0, 255, 136, ${i/20})`;
            ctx.fill();
        });

        ctx.beginPath();
        ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI*2);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    drawPlayers() {
        const ctx = this.ctx;
        this.players.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI*2);
            ctx.fillStyle = p.team.primary;
            ctx.fill();
            
            ctx.strokeStyle = p.team.secondary;
            ctx.lineWidth = 2;
            if (p === this.controlledPlayer) {
                ctx.shadowBlur = 15;
                ctx.shadowColor = p.team.primary;
                ctx.lineWidth = 4;
            }
            ctx.stroke();
            ctx.shadowBlur = 0;

            ctx.fillStyle = p.team.secondary;
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(p.number, p.x, p.y + 4);
        });
    }

    drawHUD() {
        if (this.state !== 'PLAYING') return;
        const ctx = this.ctx;
        const timeStr = `${Math.floor(this.timer/60)}:${Math.floor(this.timer%60).toString().padStart(2, '0')}`;
        
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.roundRect(this.canvas.width/2 - 60, 10, 120, 40, 10);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${this.score[0]} : ${this.score[1]}`, this.canvas.width/2, 30);
        ctx.font = '12px Arial';
        ctx.fillText(timeStr, this.canvas.width/2, 45);
    }
}

window.game = new GameEngine();
