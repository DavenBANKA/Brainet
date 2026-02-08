import confetti from 'canvas-confetti';

// High-end UI Sound URLs (CDN based, high reliability)
// professional UI sounds (locally hosted to avoid 403 Forbidden/Hotlink issues)
// TIP: Add these mp3 files to your public/sounds/ folder
const SOUNDS = {
    SUCCESS: '/sounds/success.mp3',
    LEVEL_UP: '/sounds/level-up.mp3',
    CLICK: '/sounds/click.mp3',
    ERROR: '/sounds/error.mp3'
};

class FeedbackService {
    constructor() {
        this.audioEnabled = true;
        this.availableSounds = new Set();

        // Check availability silently
        if (typeof window !== 'undefined') {
            this.init();
        }
    }

    async init() {
        // Silently check if sounds exist to avoid 404/403 console spam
        // For now, we assume they might not be there yet
    }

    // --- AUDIO ---
    play(soundKey) {
        if (!this.audioEnabled) return;

        try {
            const url = SOUNDS[soundKey];
            if (!url) return;

            const audio = new Audio(url);
            audio.volume = 0.3;

            // Defensively play
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.catch(() => {
                    // Fail silently: likely file missing or browser blocked
                    this.audioEnabled = false; // Disable for session if it fails once
                });
            }
        } catch (e) {
            // Fail silently
        }
    }

    // --- PARTICLES ---
    triggerConfetti(variant = 'default') {
        if (variant === 'default') {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ffffff']
            });
        } else if (variant === 'fireworks') {
            const duration = 5 * 1000;
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

            function randomInRange(min, max) {
                return Math.random() * (max - min) + min;
            }

            const interval = setInterval(function () {
                const timeLeft = animationEnd - Date.now();

                if (timeLeft <= 0) {
                    return clearInterval(interval);
                }

                const particleCount = 50 * (timeLeft / duration);
                // since particles fall down, start a bit higher than random
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
            }, 250);
        } else if (variant === 'stars') {
            const defaults = {
                spread: 360,
                ticks: 50,
                gravity: 0,
                decay: 0.94,
                startVelocity: 30,
                shapes: ['star'],
                colors: ['FFE400', 'FFBD00', 'E89400', 'FFCA6C', 'FDFFB8']
            };

            const shoot = () => {
                confetti({ ...defaults, particleCount: 40, scalar: 1.2 });
                confetti({ ...defaults, particleCount: 10, scalar: 0.75 });
            };

            shoot();
            setTimeout(shoot, 100);
            setTimeout(shoot, 200);
        }
    }

    // --- COMBINED EFFECTS ---
    success() {
        this.play('SUCCESS');
        this.triggerConfetti('default');
    }

    levelUp() {
        this.play('LEVEL_UP');
        this.triggerConfetti('fireworks');
    }

    achievement() {
        this.play('SUCCESS');
        this.triggerConfetti('stars');
    }
}

export const feedbackService = new FeedbackService();
