(function initAutoChainedGuidedEngine() {
    let autoStepTimer = null;

    window.autoSaveCurrentLearnedWord = function() {
        const wEl = document.getElementById('displayWord');
        if (!wEl) return null;
        const cleanW = wEl.innerText.trim();
        if (!cleanW || cleanW.endsWith('...')) return null;
        if (typeof saveCurrentWord === 'function') {
            saveCurrentWord();
        }
        return cleanW;
    };

    window.cancelAutoStepTransition = function() {
        if (autoStepTimer) {
            clearInterval(autoStepTimer);
            autoStepTimer = null;
        }
        const banner = document.getElementById('autoStepBannerMsg');
        if (banner) banner.innerHTML = '⏸️ यहीं रुके हैं — तैयार होने पर अगला चरण चुनें।';
    };

    window.triggerAutoNextStep = function(nextStepNum, labelText) {
        window.cancelAutoStepTransition();
        let sec = 3;
        const banner = document.getElementById('autoStepBannerMsg');
        const renderMsg = function(s) {
            if (!banner) return;
            banner.innerHTML = '✅ शब्द <strong>Saved</strong> में जुड़ गया! <strong>' + s + 's</strong> में अपने आप <strong>' + labelText + '</strong> शुरू हो रहा है... ' +
                '<button onclick="cancelAutoStepTransition()" style="margin-left:6px; padding:2px 8px; border-radius:6px; border:1px solid #fbbf24; background:transparent; color:#fde047; font-size:11px; cursor:pointer;">यहीं रुकें</button>';
        };
        renderMsg(sec);
        autoStepTimer = setInterval(function() {
            sec--;
            if (sec <= 0) {
                window.cancelAutoStepTransition();
                window.startGuidedStep(nextStepNum);
            } else {
                renderMsg(sec);
            }
        }, 1000);
    };

    window.generateStoryFromSavedWords = async function(targetWord) {
        const box = document.getElementById('storyBox');
        const audioCtrl = document.getElementById('storyAudioControls');
        const tip = document.getElementById('storyWordTooltip');
        if (tip) tip.style.display = 'none';
        if (audioCtrl) audioCtrl.style.display = 'none';

        const list = (typeof savedWords !== 'undefined' && Array.isArray(savedWords) && savedWords.length)
            ? savedWords.slice(-5).map(function(s) { return s.word; })
            : [targetWord || 'Thermometer'];
        if (targetWord && !list.some(function(w) { return w.toLowerCase() === targetWord.toLowerCase(); })) {
            list.push(targetWord);
        }
        const wordsStr = list.join(', ');
        const storyInp = document.getElementById('storyWordsInput');
        if (storyInp) storyInp.value = wordsStr;

        if (box) {
            box.innerHTML = '<div style="text-align:center; padding:24px; color:#c084fc;">⏳ आपके सीखे हुए शब्दों (<strong>' + wordsStr + '</strong>) से नैतिक कहानी तैयार हो रही है...</div>';
        }

        try {
            const res = await fetch('/api/moral_story', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ words: wordsStr, used_themes: [] })
            });
            const data = await res.json();
            if (data && Array.isArray(data.scenes) && data.scenes.length) {
                window.CURATED_MORAL_STORIES = window.CURATED_MORAL_STORIES || [];
                data.id = 'learned_story_' + Date.now();
                window.CURATED_MORAL_STORIES.unshift(data);
                if (typeof window.loadSpecificStoryByIndex === 'function') {
                    window.loadSpecificStoryByIndex(0, false);
                    return;
                }
            }
        } catch (e) {}
        if (typeof generateInteractiveStory === 'function') generateInteractiveStory();
    };

    window.startGuidedStep = function(stepNum) {
        window.cancelAutoStepTransition();
        const savedWord = window.autoSaveCurrentLearnedWord() || 'Thermometer';
        updateGuidedBarUI(stepNum, savedWord);

        if (stepNum === 1) {
            if (typeof switchView === 'function') switchView('learn');
        } else if (stepNum === 2) {
            if (typeof switchView === 'function') switchView('story');
            window.generateStoryFromSavedWords(savedWord);
        } else if (stepNum === 3) {
            if (typeof switchView === 'function') switchView('cards');
            if (typeof setFlashDeck === 'function' && typeof savedWords !== 'undefined' && savedWords.length) {
                setTimeout(function() { setFlashDeck('saved'); }, 150);
            }
        } else if (stepNum === 4) {
            if (typeof switchView === 'function') switchView('quiz');
        }
    };

    function updateGuidedBarUI(activeStep, wordLabel) {
        const lbl = document.getElementById('guidedCurrentWordLbl');
        if (lbl && wordLabel) lbl.innerText = wordLabel;
        [1, 2, 3, 4].forEach(function(n) {
            const b = document.getElementById('gStepBtn-' + n);
            if (!b) return;
            if (n === activeStep) {
                b.style.background = '#4f46e5';
                b.style.color = '#ffffff';
                b.style.borderColor = '#818cf8';
            } else if (n < activeStep) {
                b.style.background = 'rgba(16, 185, 129, 0.22)';
                b.style.color = '#6ee7b7';
                b.style.borderColor = '#10b981';
            } else {
                b.style.background = '#0f172a';
                b.style.color = '#94a3b8';
                b.style.borderColor = '#334155';
            }
        });
    }
        function mountGuidedPathUI() {
        const learnView = document.getElementById('view-learn');
        if (learnView && !document.getElementById('guidedPathStrip')) {
            const strip = document.createElement('div');
            strip.id = 'guidedPathStrip';
            strip.style.cssText = 'background:#1e293b; border:1px solid #4f46e5; border-radius:12px; padding:10px 14px; margin-bottom:12px; display:flex; flex-direction:column; gap:8px;';
            strip.innerHTML =
                '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">' +
                    '<span style="font-size:12.5px; color:#fbbf24; font-weight:700;">🎯 Guided Path: <strong id="guidedCurrentWordLbl" style="color:#38bdf8;">Thermometer</strong></span>' +
                    '<span id="autoStepBannerMsg" style="font-size:11.5px; color:#6ee7b7;">पाठ सुनें या अगला चरण चुनें (शब्द स्वतः Save होगा)</span>' +
                '</div>' +
                '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
                    '<button id="gStepBtn-1" onclick="startGuidedStep(1)" style="flex:1; min-width:105px; padding:7px 10px; border-radius:8px; border:1px solid #818cf8; background:#4f46e5; color:#fff; font-size:12px; font-weight:600; cursor:pointer;">① शब्द व Root</button>' +
                    '<button id="gStepBtn-2" onclick="startGuidedStep(2)" style="flex:1; min-width:105px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#94a3b8; font-size:12px; font-weight:600; cursor:pointer;">② कहानी प्रयोग ➔</button>' +
                    '<button id="gStepBtn-3" onclick="startGuidedStep(3)" style="flex:1; min-width:105px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#94a3b8; font-size:12px; font-weight:600; cursor:pointer;">③ स्मार्ट कार्ड्स ➔</button>' +
                    '<button id="gStepBtn-4" onclick="startGuidedStep(4)" style="flex:1; min-width:105px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#94a3b8; font-size:12px; font-weight:600; cursor:pointer;">④ त्वरित क्विज़ ➔</button>' +
                '</div>';
            const wordCard = learnView.querySelector('.card') || learnView.firstElementChild;
            if (wordCard) learnView.insertBefore(strip, wordCard);
        }

        const famBox = document.querySelector('#view-learn .family-box');
        if (famBox && !document.getElementById('toggleFamRevealBtn')) {
            const famChips = document.getElementById('relatedChips');
            if (famChips) {
                famChips.style.display = 'none';
                const revBtn = document.createElement('button');
                revBtn.id = 'toggleFamRevealBtn';
                revBtn.className = 'step-tab';
                revBtn.style.cssText = 'width:100%; margin-top:6px; font-size:12px; color:#a5b4fc; border-color:#4f46e5;';
                revBtn.innerText = '🔗 संबंधित परिवार के शब्द देखें (वैकल्पिक)';
                revBtn.onclick = function() {
                    const isHidden = famChips.style.display === 'none';
                    famChips.style.display = isHidden ? 'flex' : 'none';
                    revBtn.innerText = isHidden ? '🔼 परिवार के शब्द छिपाएं' : '🔗 संबंधित परिवार के शब्द देखें (वैकल्पिक)';
                };
                famChips.parentElement.insertBefore(revBtn, famChips);
            }
        }

        const storyView = document.getElementById('view-story');
        if (storyView && !document.getElementById('storyToCardsBridge')) {
            const bridge1 = document.createElement('div');
            bridge1.id = 'storyToCardsBridge';
            bridge1.style.cssText = 'margin-top:12px; display:flex; justify-content:flex-end; gap:8px;';
            bridge1.innerHTML =
                '<button class="btn-search" style="background:#4f46e5; padding:10px 16px;" onclick="startGuidedStep(3)">③ स्मार्ट कार्ड्स पर जाएं ➔</button>' +
                '<button class="btn-search" style="background:#059669; padding:10px 16px;" onclick="startGuidedStep(4)">④ सीधे क्विज़ दें ➔</button>';
            storyView.appendChild(bridge1);
        }

        const cardsView = document.getElementById('view-cards');
        if (cardsView && !document.getElementById('cardsToQuizBridge')) {
            const bridge2 = document.createElement('div');
            bridge2.id = 'cardsToQuizBridge';
            bridge2.style.cssText = 'margin-top:12px; display:flex; justify-content:flex-end;';
            bridge2.innerHTML = '<button class="btn-search" style="background:#059669; padding:10px 16px;" onclick="startGuidedStep(4)">④ इस पाठ का क्विज़ दें ➔</button>';
            cardsView.appendChild(bridge2);
        }
    }

    if (typeof window.renderWordData === 'function') {
        const origRenderForPath = window.renderWordData;
        window.renderWordData = function(data) {
            origRenderForPath(data);
            if (data && data.word) {
                updateGuidedBarUI(1, data.word);
                const banner = document.getElementById('autoStepBannerMsg');
                if (banner) banner.innerHTML = 'पाठ सुनें या अगला चरण चुनें (शब्द स्वतः Save होगा)';
            }
        };
    }

    window.saveCurrentStoryWords = function() {
        if (typeof savedWords === 'undefined') return 0;
        const g = window.storyGlossary || {};
        const storyBox = document.getElementById('storyBox');
        const domWords = storyBox ? Array.from(storyBox.querySelectorAll('.highlight-word')).map(function(el) { return el.innerText.trim(); }) : [];
        const allCandidates = Object.keys(g).concat(domWords);
        let addedCount = 0;

        allCandidates.forEach(function(rawW) {
            const cleanW = String(rawW || '').trim();
            if (!cleanW) return;
            const properWord = cleanW.charAt(0).toUpperCase() + cleanW.slice(1);
            const gKey = Object.keys(g).find(function(k) { return k.toLowerCase() === cleanW.toLowerCase(); });
            const info = gKey ? (g[gKey] || {}) : {};
            const exists = savedWords.some(function(item) {
                return String(item.word || '').toLowerCase() === properWord.toLowerCase();
            });
            if (!exists) {
                savedWords.push({
                    word: properWord,
                    hindi: info.hindi || 'Story Word',
                    personalSentence: info.root ? ('Root: ' + info.root) : '',
                    fullData: null
                });
                addedCount++;
            }
        });
        try { localStorage.setItem('wordroot_saved', JSON.stringify(savedWords)); } catch (e) {}
        if (typeof updateSavedUI === 'function') updateSavedUI();
        return addedCount;
    };

    window.triggerStoryToCardsCountdown = function() {
        const bridge = document.getElementById('storyToCardsBridge');
        if (!bridge) return;
        let sec = 3;
        if (window.__storyNextTimer) clearInterval(window.__storyNextTimer);
        const updateTxt = function(s) {
            bridge.innerHTML =
                '<div style="width:100%; background:#1e1b4b; border:1px solid #10b981; border-radius:10px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
                    '<span style="color:#6ee7b7; font-size:12.5px;">✅ कहानी के सभी शब्द <strong>Saved</strong> में जुड़ गए! <strong>' + s + 's</strong> में <strong>③ स्मार्ट कार्ड्स</strong> शुरू हो रहे हैं...</span>' +
                    '<div style="display:flex; gap:6px;">' +
                        '<button class="step-tab" onclick="clearInterval(window.__storyNextTimer); this.parentElement.parentElement.innerHTML=\'<span style=color:#fbbf24;font-size:12px;>⏸️ यहीं रुके हैं</span><button class=btn-search style=background:#4f46e5; onclick=startGuidedStep(3)>③ स्मार्ट कार्ड्स पर जाएं ➔</button>\'">यहीं रुकें</button>' +
                        '<button class="btn-search" style="background:#4f46e5;" onclick="clearInterval(window.__storyNextTimer); startGuidedStep(3)">अभी जाएं ➔</button>' +
                    '</div>' +
                '</div>';
        };
        updateTxt(sec);
        window.__storyNextTimer = setInterval(function() {
            sec--;
            if (sec <= 0) {
                clearInterval(window.__storyNextTimer);
                window.startGuidedStep(3);
            } else {
                updateTxt(sec);
            }
        }, 1000);
    };

    if (typeof window.renderWordData === 'function') {
        const origRenderForPath = window.renderWordData;
        window.renderWordData = function(data) {
            origRenderForPath(data);
            if (data && data.word) {
                updateGuidedBarUI(1, data.word);
                const banner = document.getElementById('autoStepBannerMsg');
                if (banner) banner.innerHTML = 'पाठ सुनें या अगला चरण चुनें (शब्द स्वतः Save होगा)';
            }
        };
    }

    const origPlayLessonFn = window.playTeacherClips;
    if (typeof origPlayLessonFn === 'function') {
        window.playTeacherClips = function(clips, onComplete) {
            const learnView = document.getElementById('view-learn');
            const isFullLesson = learnView && learnView.classList.contains('active') && Array.isArray(clips) && clips.length >= 4;
            origPlayLessonFn(clips, function() {
                if (typeof onComplete === 'function') onComplete();
                if (isFullLesson) {
                    window.autoSaveCurrentLearnedWord();
                    window.triggerAutoNextStep(2, '② कहानी प्रयोग');
                }
            });
        };
    }

    let storyAudioStarted = false;
    let lastSceneArrivalTs = 0;
    window.__savedCardsSeenCount = 0;

    document.addEventListener('click', function(e) {
        const b = e.target.closest('button');
        const txt = b ? (b.innerText || '') : '';

        if (b && b.closest('#view-story') && (txt.indexOf('सुनें') !== -1 || txt.indexOf('Pause') !== -1)) {
            storyAudioStarted = true;
            lastSceneArrivalTs = Date.now();
        }

        if (b && b.closest('#view-cards') && (txt.indexOf('अगला') !== -1 || txt.indexOf('Flip') !== -1)) {
            const totalSaved = (typeof savedWords !== 'undefined' && savedWords.length) ? savedWords.length : 1;
            if (txt.indexOf('अगला') !== -1) {
                window.__savedCardsSeenCount = (window.__savedCardsSeenCount || 0) + 1;
                if (window.__savedCardsSeenCount >= totalSaved) {
                    window.triggerCardsToQuizCountdown();
                }
            }
        }
    }, true);

    setInterval(function() {
        const storyView = document.getElementById('view-story');
        if (!storyAudioStarted || !storyView || !storyView.classList.contains('active')) return;
        const isPaused = !!window.__APP_AUDIO_PAUSED;
        const isPlaying = (typeof activeAudio !== 'undefined' && activeAudio && !activeAudio.paused) ||
                          (window.speechSynthesis && window.speechSynthesis.speaking);
        const viewTxt = storyView.innerText || '';
        const sceneMatch = viewTxt.match(/Scene\s+(\d+)\s*\/\s*(\d+)/i);
        const atEnd = sceneMatch && parseInt(sceneMatch[1], 10) >= parseInt(sceneMatch[2], 10);

        if (atEnd && !isPlaying && !isPaused) {
            if (Date.now() - lastSceneArrivalTs < 2800) return;
            storyAudioStarted = false;
            window.saveCurrentStoryWords();
            window.triggerStoryToCardsCountdown();
        } else if (atEnd && isPlaying) {
            lastSceneArrivalTs = Date.now();
        }
    }, 800);

    const origSwitchForCards = window.switchView;
    if (typeof origSwitchForCards === 'function') {
        window.switchView = function(v) {
            origSwitchForCards(v);
            if (v === 'cards') {
                window.__savedCardsSeenCount = 0;
                setTimeout(function() { window.activateSavedCardsDeckDefault(); }, 180);
            }
        };
    }

    mountGuidedPathUI();
})();

