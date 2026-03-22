'use strict';

import { TEAMS } from './game.js';

const CONFIG = {
    premiumKey: 'footballsa_premium',
    coinsKey: 'footballsa_coins',
    statsKey: 'footballsa_stats',
    premiumPrice: 29,
    payfastMerchantId: '10000100', // Placeholder
    coinPacks: [
        { name: 'Starter Pack', coins: 100, price: 10, color: '#00bfff' },
        { name: 'Fan Pack', coins: 300, price: 25, color: '#ff6600', badge: 'BEST VALUE' },
        { name: 'Legend Pack', coins: 700, price: 50, color: '#ffd700' }
    ]
};

class UIManager {
    constructor() {
        this.coins = parseInt(localStorage.getItem(CONFIG.coinsKey) || 50);
        this.premium = localStorage.getItem(CONFIG.premiumKey) === 'true';
        this.p1Team = null;
        this.p2Team = null;
        this.mode = '1P';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateCoinDisplay();
        this.renderTeamGrid();
        this.checkUrlParams();
        
        if (this.premium) this.enablePremium();
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('btn-play-1p').onclick = () => { this.mode = '1P'; this.showScreen('screen-team-select'); };
        document.getElementById('btn-play-2p').onclick = () => { this.mode = '2P'; this.showScreen('screen-team-select'); };
        document.getElementById('btn-shop').onclick = () => this.showScreen('screen-shop');
        document.getElementById('btn-settings').onclick = () => this.showScreen('screen-settings');
        
        document.querySelectorAll('.btn-back').forEach(btn => {
            btn.onclick = () => this.showScreen('screen-menu');
        });

        // Team Search
        document.getElementById('team-search').oninput = (e) => this.renderTeamGrid(e.target.value);

        // Kickoff
        document.getElementById('btn-kickoff').onclick = () => {
            this.showScreen('none');
            window.game.startMatch(this.p1Team, this.p2Team, this.mode);
        };

        // Game Over
        document.getElementById('btn-restart').onclick = () => {
            this.showScreen('none');
            window.game.startMatch(this.p1Team, this.p2Team, this.mode);
        };
        document.getElementById('btn-menu').onclick = () => this.showScreen('screen-menu');
        document.getElementById('btn-share').onclick = () => this.shareResult();

        // Controls
        const ctrlIds = ['ctrl-up', 'ctrl-down', 'ctrl-left', 'ctrl-right', 'ctrl-shoot', 'ctrl-pass'];
        ctrlIds.forEach(id => {
            const el = document.getElementById(id);
            el.ontouchstart = (e) => { e.preventDefault(); window.game.keys[id] = true; };
            el.ontouchend = () => { window.game.keys[id] = false; };
            el.onmousedown = () => { window.game.keys[id] = true; };
            el.onmouseup = () => { window.game.keys[id] = false; };
        });

        // Keyboard
        window.onkeydown = (e) => window.game.keys[e.code] = true;
        window.onkeyup = (e) => window.game.keys[e.code] = false;
    }

    showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
        const target = document.getElementById(id);
        if (target) target.classList.remove('hidden');
        
        if (id === 'none') {
            document.getElementById('controls').classList.remove('hidden');
        } else {
            document.getElementById('controls').classList.add('hidden');
        }
    }

    renderTeamGrid(filter = '') {
        const grid = document.getElementById('team-grid');
        grid.innerHTML = '';
        
        TEAMS.filter(t => t.name.toLowerCase().includes(filter.toLowerCase())).forEach(team => {
            const card = document.createElement('div');
            card.className = `glass team-card ${this.p1Team === team || this.p2Team === team ? 'selected' : ''}`;
            card.style.borderLeftColor = team.primary;
            
            card.innerHTML = `
                <div class="team-badge" style="background:${team.primary}; color:${team.secondary}">${team.abbr}</div>
                <div style="font-weight:bold; font-size:14px">${team.name}</div>
                <div style="color:var(--gold); font-size:10px">${'★'.repeat(team.rating)}</div>
                ${team.locked && !this.premium ? `
                    <div class="locked-overlay">
                        <span>🔒</span>
                        <span>${team.cost} coins</span>
                    </div>
                ` : ''}
            `;
            
            card.onclick = () => this.selectTeam(team);
            grid.appendChild(card);
        });
    }

    selectTeam(team) {
        if (team.locked && !this.premium) {
            if (this.spendCoins(team.cost)) {
                team.locked = false;
                this.showToast(`Unlocked ${team.name}!`, 'success');
                this.renderTeamGrid();
            } else {
                this.showToast('Not enough coins!', 'error');
            }
            return;
        }

        if (!this.p1Team) {
            this.p1Team = team;
            document.getElementById('p1-badge').style.background = team.primary;
            document.getElementById('p1-badge').innerText = team.abbr;
            document.getElementById('p1-name').innerText = team.name;
            
            if (this.mode === '1P') {
                // Auto select AI opponent
                this.p2Team = TEAMS.find(t => t !== team && !t.locked) || TEAMS[1];
                document.getElementById('p2-badge').style.background = this.p2Team.primary;
                document.getElementById('p2-badge').innerText = this.p2Team.abbr;
                document.getElementById('p2-name').innerText = this.p2Team.name;
                document.getElementById('btn-kickoff').disabled = false;
            }
        } else {
            this.p2Team = team;
            document.getElementById('p2-badge').style.background = team.primary;
            document.getElementById('p2-badge').innerText = team.abbr;
            document.getElementById('p2-name').innerText = team.name;
            document.getElementById('btn-kickoff').disabled = false;
        }
        this.renderTeamGrid();
    }

    spendCoins(amount) {
        if (this.coins >= amount) {
            this.coins -= amount;
            this.updateCoinDisplay();
            localStorage.setItem(CONFIG.coinsKey, this.coins);
            return true;
        }
        return false;
    }

    addCoins(amount) {
        this.coins += amount;
        this.updateCoinDisplay();
        localStorage.setItem(CONFIG.coinsKey, this.coins);
    }

    updateCoinDisplay() {
        document.getElementById('menu-coin-count').innerText = this.coins;
        document.getElementById('shop-coin-count').innerText = this.coins;
    }

    showGoalCelebration(teamName, teamColor) {
        const overlay = document.getElementById('goal-celebration');
        overlay.style.background = `${teamColor}44`;
        document.getElementById('goal-team').innerText = teamName;
        overlay.classList.remove('hidden');
        
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        
        setTimeout(() => overlay.classList.add('hidden'), 2000);
    }

    showGameOver(s1, s2, t1, t2) {
        this.showScreen('screen-gameover');
        document.getElementById('score-1').innerText = s1;
        document.getElementById('score-2').innerText = s2;
        
        const winner = s1 > s2 ? t1.name : (s2 > s1 ? t2.name : "DRAW");
        document.getElementById('winner-name').innerText = s1 === s2 ? "IT'S A DRAW!" : `${winner} WINS! 🏆`;
        
        const reward = s1 > s2 ? 20 : (s1 === s2 ? 10 : 5);
        this.addCoins(reward);
        document.getElementById('coin-reward').innerText = `+${reward} coins earned!`;
    }

    showToast(msg, type) {
        const toast = document.createElement('div');
        toast.className = `toast glass`;
        toast.style.color = type === 'success' ? 'var(--green)' : (type === 'error' ? 'var(--pink)' : 'var(--gold)');
        toast.innerText = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    enablePremium() {
        this.premium = true;
        localStorage.setItem(CONFIG.premiumKey, 'true');
        document.querySelectorAll('.premium-crown').forEach(c => c.classList.remove('hidden'));
        document.querySelectorAll('.ad-slot').forEach(a => a.style.display = 'none');
    }

    checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        if (params.has('premium')) {
            this.enablePremium();
            this.showToast('Premium Activated! 👑', 'gold');
        }
        if (params.has('coins')) {
            const amount = parseInt(params.get('coins'));
            this.addCoins(amount);
            this.showToast(`${amount} coins added!`, 'gold');
        }
    }

    shareResult() {
        if (navigator.share) {
            navigator.share({
                title: 'FootballSA',
                text: `I just played FootballSA! Score: ${window.game.score[0]} - ${window.game.score[1]}. Play now: ${window.location.href}`,
                url: window.location.href
            });
        }
    }
}

window.ui = new UIManager();
