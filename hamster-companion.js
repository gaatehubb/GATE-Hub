/**
 * 🐾 Weezy Desktop Companion
 * Replicates the Python desktop pet behavior
 */

(function() {
    'use strict';

    // Motivational quotes for GATE
    const MOTIVATIONAL_QUOTES = [
        "You've got this!",
        "One step closer to IIT!",
        "Believe in yourself!",
        "Hard work pays off!",
        "Stay focused, stay strong!",
        "You're doing amazing!",
        "IISc/IIT is just a step away!",
        "Keep pushing forward!",
        "Success is near!",
        "Your dreams are valid!",
        "Every problem solved = progress!",
        "Champions never quit!",
        "Trust the process!",
        "You're stronger than you think!",
        "Make it happen!"
    ];

    // Idle warning messages
    const IDLE_MESSAGES = [
        "Screen idle for 5 mins... Please don't waste time!",
        "Hey! Are you still there? Time is precious!",
        "If you're solving something, sorry for interrupting!",
        "5 minutes idle... Stay focused!",
        "Don't let time slip away! Get back to studying!"
    ];

    // Sprite paths
    const SPRITES = {
        blink: [
            'weezy/movements/blink/a_sit_eyes_open.png',
            'weezy/movements/blink/sit_eyes_closed.png',
            'weezy/movements/blink/sit_eyes_open.png'
        ],
        tilt: [
            'weezy/movements/tilt/left-tilt.png',
            'weezy/movements/tilt/right-tilt.png'
        ],
        sleep: ['weezy/movements/sleep/sleep.png'],
        yawn: ['weezy/movements/react/a_yawn.png'],
        reactSleep: ['weezy/movements/react/sleep.png'],
        happy: ['weezy/movements/happy/happy.png'],
        angry: ['weezy/movements/angry/angry.png'],
        question: ['weezy/movements/question/question.png'],
        stand: ['weezy/movements/stand/stand.png'],
        walkLeft: [
            'weezy/movements/walk/left/left_1.png',
            'weezy/movements/walk/left/left_2.png'
        ],
        walkRight: [
            'weezy/movements/walk/right/right_1.png',
            'weezy/movements/walk/right/right_2.png'
        ]
    };

    // State
    let state = {
        isSleeping: false,
        isDragging: false,
        targetPos: null,
        currentAnimation: 'blink',
        frameIndex: 0,
        blinkLoopCount: 0,
        blinkTargetLoops: 6,
        tiltShownThisCycle: false,
        clickCount: 0,
        currentReaction: null,
        reactionLoopCount: 0,
        dragStartPos: { x: 0, y: 0 },
        dragOffset: { x: 0, y: 0 },
        shakePositions: [],
        shakeDirectionChanges: 0,
        lastShakeDirection: null,
        position: { x: 20, y: 20 }
    };

    // Timers
    let animTimer = null;
    let moveTimer = null;
    let sleepTimer = null;
    let clickTimer = null;
    let doubleClickTimer = null;
    let happyDelayTimer = null;
    let blinkPauseTimer = null;
    let idleTimer = null;
    let lastActivityTime = Date.now();

    // Create companion element
    function createCompanion() {
        const container = document.createElement('div');
        container.id = 'weezy-companion';
        container.innerHTML = `
            <div class="weezy-speech-bubble" id="weezy-bubble" style="display: none;">
                <span id="weezy-bubble-text"></span>
            </div>
            <img src="${SPRITES.blink[0]}" alt="Weezy" id="weezy-img" draggable="false">
        `;
        document.body.appendChild(container);
        
        // Set initial position
        container.style.left = state.position.x + 'px';
        container.style.bottom = state.position.y + 'px';
        
        return container;
    }

    // Inject styles
    function injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            #weezy-companion {
                position: fixed;
                bottom: 20px;
                left: 20px;
                z-index: 99999;
                cursor: pointer;
                user-select: none;
                touch-action: none;
            }

            #weezy-companion img {
                width: 120px;
                height: auto;
                image-rendering: pixelated;
                image-rendering: crisp-edges;
                filter: drop-shadow(2px 4px 8px rgba(0,0,0,0.3));
                pointer-events: none;
            }

            #weezy-companion.dragging {
                cursor: grabbing;
            }

            /* Speech Bubble - Cloud Style */
            .weezy-speech-bubble {
                position: absolute;
                bottom: 100%;
                left: 50%;
                transform: translateX(-50%);
                margin-bottom: 15px;
                background: linear-gradient(180deg, #ffffff 0%, #f0f4ff 100%);
                border-radius: 20px;
                padding: 12px 18px;
                box-shadow: 
                    0 4px 15px rgba(0, 0, 0, 0.1),
                    0 2px 5px rgba(0, 0, 0, 0.08),
                    inset 0 2px 10px rgba(255, 255, 255, 0.9);
                white-space: nowrap;
                font-family: 'Comic Sans MS', 'Segoe UI', cursive, sans-serif;
                font-size: 13px;
                color: #333;
                animation: bubbleFloat 0.4s ease-out;
                border: 2px solid rgba(200, 220, 255, 0.6);
            }

            /* Cloud tail */
            .weezy-speech-bubble::before {
                content: '';
                position: absolute;
                bottom: -12px;
                left: 50%;
                transform: translateX(-50%);
                width: 20px;
                height: 15px;
                background: linear-gradient(180deg, #f0f4ff 0%, #e8eeff 100%);
                border-radius: 50%;
                box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
            }

            .weezy-speech-bubble::after {
                content: '';
                position: absolute;
                bottom: -20px;
                left: 50%;
                transform: translateX(-50%);
                width: 12px;
                height: 10px;
                background: linear-gradient(180deg, #e8eeff 0%, #dde5ff 100%);
                border-radius: 50%;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.03);
            }

            @keyframes bubbleFloat {
                0% {
                    opacity: 0;
                    transform: translateX(-50%) translateY(10px) scale(0.8);
                }
                50% {
                    transform: translateX(-50%) translateY(-5px) scale(1.05);
                }
                100% {
                    opacity: 1;
                    transform: translateX(-50%) translateY(0) scale(1);
                }
            }

            /* Gentle floating animation while visible */
            .weezy-speech-bubble.visible {
                animation: bubbleFloat 0.4s ease-out, gentleFloat 3s ease-in-out infinite 0.4s;
            }

            @keyframes gentleFloat {
                0%, 100% { transform: translateX(-50%) translateY(0); }
                50% { transform: translateX(-50%) translateY(-3px); }
            }

            #weezy-bubble-text {
                display: block;
                text-align: center;
                line-height: 1.4;
            }

            @media (max-width: 768px) {
                #weezy-companion img {
                    width: 80px;
                }
                
                .weezy-speech-bubble {
                    font-size: 11px;
                    padding: 8px 12px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Speech bubble system
    let bubbleTimer = null;
    let motivationTimer = null;
    let waterTimer = null;
    let quoteIndex = 0;

    function showBubble(text, duration = 4000) {
        const bubble = document.getElementById('weezy-bubble');
        const textEl = document.getElementById('weezy-bubble-text');
        
        if (!bubble || !textEl) return;
        
        // Clear existing timer
        if (bubbleTimer) {
            clearTimeout(bubbleTimer);
        }
        
        textEl.textContent = text;
        bubble.style.display = 'block';
        bubble.classList.remove('visible');
        bubble.offsetHeight; // Force reflow
        bubble.classList.add('visible');
        
        bubbleTimer = setTimeout(() => {
            bubble.style.display = 'none';
            bubble.classList.remove('visible');
        }, duration);
    }

    function showMotivationalQuote() {
        if (state.isSleeping) return;
        
        const quote = MOTIVATIONAL_QUOTES[quoteIndex];
        quoteIndex = (quoteIndex + 1) % MOTIVATIONAL_QUOTES.length;
        showBubble(quote, 5000);
    }

    function showWaterReminder() {
        if (state.isSleeping) return;
        showBubble("Stay hydrated! Drink some water~", 6000);
    }

    function showIdleWarning() {
        if (state.isSleeping) return;
        const message = IDLE_MESSAGES[random(0, IDLE_MESSAGES.length - 1)];
        showBubble(message, 6000);
        
        // Walk to get attention
        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        const x = random(screenWidth / 3, (screenWidth * 2) / 3);
        const y = random(screenHeight / 3, (screenHeight * 2) / 3);
        walkTo(x, y);
    }

    function resetIdleTimer() {
        lastActivityTime = Date.now();
        clearTimeout(idleTimer);
        // Check for idle every 5 minutes
        idleTimer = setTimeout(showIdleWarning, 5 * 60 * 1000);
    }

    function trackUserActivity() {
        ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'].forEach(event => {
            document.addEventListener(event, () => {
                resetIdleTimer();
            }, { passive: true });
        });
    }

    function startMessageTimers() {
        // Motivational quote every 3 minutes
        motivationTimer = setInterval(showMotivationalQuote, 3 * 60 * 1000);
        
        // Water reminder every 10 minutes
        waterTimer = setInterval(showWaterReminder, 10 * 60 * 1000);
        
        // Start idle tracking
        resetIdleTimer();
        trackUserActivity();
    }

    // Helper functions
    function random(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function setSprite(src) {
        const img = document.getElementById('weezy-img');
        if (img) img.src = src;
    }

    // Animation system
    function playAnimation(animName, interval = 150, onComplete = null) {
        stopAnimation();
        
        state.currentAnimation = animName;
        state.frameIndex = 0;
        
        const frames = SPRITES[animName];
        if (!frames || frames.length === 0) return;
        
        setSprite(frames[0]);
        
        if (frames.length === 1) {
            // Single frame - just show it
            if (onComplete) {
                setTimeout(() => onComplete(1), interval);
            }
            return;
        }
        
        animTimer = setInterval(() => {
            state.frameIndex = (state.frameIndex + 1) % frames.length;
            setSprite(frames[state.frameIndex]);
            
            // Loop completed
            if (state.frameIndex === 0 && onComplete) {
                onComplete(++state.reactionLoopCount);
            }
        }, interval);
    }

    function stopAnimation() {
        if (animTimer) {
            clearInterval(animTimer);
            animTimer = null;
        }
        state.reactionLoopCount = 0;
    }

    // Blink animation with natural pauses
    function loadBlinkAnimation() {
        state.currentReaction = null;
        playAnimation('blink', 150, onBlinkComplete);
    }

    function onBlinkComplete(loopCount) {
        if (state.isSleeping || state.targetPos) return;
        
        state.blinkLoopCount = loopCount;
        
        // After target blinks, show tilt
        if (loopCount >= state.blinkTargetLoops && !state.tiltShownThisCycle) {
            state.tiltShownThisCycle = true;
            loadTiltAnimation();
        } else {
            // Pause between blinks (2-3 seconds)
            stopAnimation();
            const pauseDuration = random(2500, 3000);
            blinkPauseTimer = setTimeout(resumeBlinkAnimation, pauseDuration);
        }
    }

    function resumeBlinkAnimation() {
        if (!state.isSleeping && !state.targetPos) {
            playAnimation('blink', 150, onBlinkComplete);
        }
    }

    // Tilt animation
    function loadTiltAnimation() {
        playAnimation('tilt', 600, onTiltComplete);
    }

    function onTiltComplete(loopCount) {
        if (state.isSleeping || state.targetPos) return;
        
        if (loopCount >= 1) {
            // Start new blink cycle
            state.blinkLoopCount = 0;
            state.blinkTargetLoops = random(4, 5);
            state.tiltShownThisCycle = false;
            loadBlinkAnimation();
            resetSleepTimer();
        }
    }

    // Reaction animations
    function loadQuestionAnimation() {
        state.currentReaction = 'question';
        playAnimation('question', 400, onReactionComplete);
    }

    function loadHappyAnimation() {
        state.currentReaction = 'happy';
        playAnimation('happy', 400, onReactionComplete);
    }

    function loadAngryAnimation() {
        state.currentReaction = 'angry';
        playAnimation('angry', 500, onReactionComplete);
    }

    function onReactionComplete(loopCount) {
        if (state.isSleeping || state.targetPos) return;
        
        // Angry plays 3 loops, others play 1
        const requiredLoops = state.currentReaction === 'angry' ? 3 : 1;
        
        if (loopCount >= requiredLoops) {
            state.blinkLoopCount = 0;
            state.blinkTargetLoops = random(4, 5);
            state.tiltShownThisCycle = false;
            state.clickCount = 0;
            state.currentReaction = null;
            loadBlinkAnimation();
            resetSleepTimer();
        }
    }

    // Walking
    function walkTo(targetX, targetY) {
        if (state.isSleeping) return;
        
        wakeUp();
        
        const companion = document.getElementById('weezy-companion');
        const currentX = parseInt(companion.style.left) || 20;
        const currentY = window.innerHeight - parseInt(companion.style.bottom) - 120;
        
        // Prevent straight vertical movement
        let horizontalDistance = Math.abs(targetX - currentX);
        if (horizontalDistance < 50) {
            targetX += random(-1, 1) > 0 ? 100 : -100;
        }
        
        state.targetPos = { x: targetX, y: targetY };
        
        // Choose walk direction
        if (targetX < currentX) {
            playAnimation('walkLeft', 150);
        } else {
            playAnimation('walkRight', 150);
        }
        
        moveTimer = setInterval(moveStep, 30);
    }

    function moveStep() {
        if (!state.targetPos || state.isSleeping) {
            stopMovement();
            return;
        }
        
        const companion = document.getElementById('weezy-companion');
        const currentX = parseInt(companion.style.left) || 20;
        const currentY = window.innerHeight - parseInt(companion.style.bottom) - 120;
        
        const dx = state.targetPos.x - currentX;
        const dy = state.targetPos.y - currentY;
        const step = 5;
        
        // Reached destination
        if (Math.abs(dx) <= step && Math.abs(dy) <= step) {
            companion.style.left = state.targetPos.x + 'px';
            companion.style.bottom = (window.innerHeight - state.targetPos.y - 120) + 'px';
            stopMovement();
            
            // Return to blink
            state.blinkLoopCount = 0;
            state.blinkTargetLoops = random(4, 5);
            state.tiltShownThisCycle = false;
            loadBlinkAnimation();
            resetSleepTimer();
            return;
        }
        
        // Move towards target
        let moveX = 0, moveY = 0;
        
        if (Math.abs(dx) > step) moveX = dx > 0 ? step : -step;
        else if (dx !== 0) moveX = dx;
        
        if (Math.abs(dy) > step) moveY = dy > 0 ? step : -step;
        else if (dy !== 0) moveY = dy;
        
        // Prevent vertical-only movement
        if (moveX === 0 && moveY !== 0) {
            stopMovement();
            loadBlinkAnimation();
            resetSleepTimer();
            return;
        }
        
        companion.style.left = (currentX + moveX) + 'px';
        companion.style.bottom = (window.innerHeight - currentY - moveY - 120) + 'px';
    }

    function stopMovement() {
        if (moveTimer) {
            clearInterval(moveTimer);
            moveTimer = null;
        }
        state.targetPos = null;
    }

    // Sleep system
    function goToSleep() {
        if (state.targetPos || state.isSleeping) return;
        
        state.isSleeping = true;
        clearTimeout(sleepTimer);
        stopAnimation();
        clearTimeout(blinkPauseTimer);
        
        // Step 1: Yawn
        setSprite(SPRITES.yawn[0]);
        
        // Step 2: React sleep image
        setTimeout(() => {
            setSprite(SPRITES.reactSleep[0]);
        }, 1200);
        
        // Step 3: Sleep animation
        const reactSleepDuration = random(3000, 4000);
        setTimeout(() => {
            playAnimation('sleep', 1200);
        }, 1200 + reactSleepDuration);
        
        // Step 4: Wake up naturally
        const sleepDuration = random(180000, 240000); // 3-4 minutes
        setTimeout(wakeUp, sleepDuration);
    }

    function wakeUp() {
        if (state.isSleeping) {
            state.isSleeping = false;
            state.blinkLoopCount = 0;
            state.blinkTargetLoops = random(4, 5);
            state.tiltShownThisCycle = false;
            loadBlinkAnimation();
        }
        resetSleepTimer();
    }

    function wakeUpWithTilt() {
        if (state.isSleeping) {
            state.isSleeping = false;
            clearTimeout(blinkPauseTimer);
            loadTiltAnimation();
            resetSleepTimer();
        }
    }

    function resetSleepTimer() {
        clearTimeout(sleepTimer);
        sleepTimer = setTimeout(goToSleep, 120000); // 2 minutes
    }

    // Click handling
    function handleSingleClick() {
        if (state.clickCount === 1 && !state.targetPos && !state.isSleeping) {
            clearTimeout(blinkPauseTimer);
            loadQuestionAnimation();
        }
    }

    function triggerHappy() {
        if (state.clickCount === 2 && !state.targetPos && !state.isSleeping) {
            clearTimeout(blinkPauseTimer);
            loadHappyAnimation();
        }
    }

    function resetClickCount() {
        state.clickCount = 0;
    }

    // Event handlers
    function onMouseDown(e) {
        e.preventDefault();
        
        if (e.button === 2) {
            // Right click - sleep
            if (!state.isSleeping) {
                goToSleep();
            }
            return;
        }
        
        if (e.button === 0) {
            // Left click
            const rect = e.target.getBoundingClientRect();
            state.dragStartPos = { x: e.clientX, y: e.clientY };
            state.dragOffset = { 
                x: e.clientX - rect.left, 
                y: e.clientY - rect.top 
            };
        }
    }

    function onMouseMove(e) {
        if (e.buttons !== 1 || state.isSleeping) return;
        
        const distance = Math.abs(e.clientX - state.dragStartPos.x) + Math.abs(e.clientY - state.dragStartPos.y);
        
        if (distance > 5) {
            if (!state.isDragging) {
                state.isDragging = true;
                document.getElementById('weezy-companion').classList.add('dragging');
                stopMovement();
                state.shakePositions = [e.clientY];
                state.shakeDirectionChanges = 0;
                state.lastShakeDirection = null;
            }
            
            // Shake detection
            if (state.isDragging && state.shakePositions.length > 0) {
                const lastY = state.shakePositions[state.shakePositions.length - 1];
                const yDiff = e.clientY - lastY;
                
                if (Math.abs(yDiff) > 15) {
                    const currentDirection = yDiff > 0 ? 'down' : 'up';
                    
                    if (state.lastShakeDirection && currentDirection !== state.lastShakeDirection) {
                        state.shakeDirectionChanges++;
                        
                        if (state.shakeDirectionChanges >= 3) {
                            // Shake detected!
                            state.isDragging = false;
                            state.shakePositions = [];
                            state.shakeDirectionChanges = 0;
                            state.lastShakeDirection = null;
                            document.getElementById('weezy-companion').classList.remove('dragging');
                            clearTimeout(blinkPauseTimer);
                            loadAngryAnimation();
                            return;
                        }
                    }
                    
                    state.lastShakeDirection = currentDirection;
                    state.shakePositions.push(e.clientY);
                    if (state.shakePositions.length > 5) state.shakePositions.shift();
                }
            }
            
            // Move companion
            const companion = document.getElementById('weezy-companion');
            companion.style.left = (e.clientX - state.dragOffset.x) + 'px';
            companion.style.bottom = (window.innerHeight - e.clientY - 120 + state.dragOffset.y) + 'px';
        }
    }

    function onMouseUp(e) {
        if (e.button !== 0) return;
        
        if (state.isDragging) {
            // Drag ended - show tilt
            state.isDragging = false;
            state.shakePositions = [];
            state.shakeDirectionChanges = 0;
            state.lastShakeDirection = null;
            document.getElementById('weezy-companion').classList.remove('dragging');
            
            if (!state.isSleeping) {
                clearTimeout(blinkPauseTimer);
                loadTiltAnimation();
            }
        } else {
            // Click without drag
            if (state.isSleeping) {
                wakeUpWithTilt();
                return;
            }
            
            if (!state.targetPos) {
                state.clickCount++;
                
                clearTimeout(clickTimer);
                clickTimer = setTimeout(resetClickCount, 2000);
                
                if (state.clickCount >= 3) {
                    // Triple click - angry
                    clearTimeout(doubleClickTimer);
                    clearTimeout(happyDelayTimer);
                    clearTimeout(blinkPauseTimer);
                    loadAngryAnimation();
                } else if (state.clickCount === 2) {
                    // Double click - wait for triple
                    clearTimeout(doubleClickTimer);
                    happyDelayTimer = setTimeout(triggerHappy, 400);
                } else if (state.clickCount === 1) {
                    // Single click - wait for double
                    doubleClickTimer = setTimeout(handleSingleClick, 300);
                }
            }
        }
    }

    function onContextMenu(e) {
        e.preventDefault();
    }

    // Initialize
    function init() {
        injectStyles();
        const companion = createCompanion();
        
        // Event listeners
        companion.addEventListener('mousedown', onMouseDown);
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        companion.addEventListener('contextmenu', onContextMenu);
        
        // Start behaviors
        loadBlinkAnimation();
        resetSleepTimer();
        
        // Show initial greeting
        setTimeout(() => {
            showBubble("Happy studying! All the best!", 5000);
        }, 1500);
        
        // Start motivational messages, water reminders, and idle tracking
        startMessageTimers();
        
        console.log('Weezy companion loaded!');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
