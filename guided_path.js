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
        let sec = 2;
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

    window.activateSavedCardsDeckDefault = function() {
        const sw = (typeof savedWords !== 'undefined') ? savedWords : [];
        if (sw.length && typeof window.loadSmartDeck === 'function') {
            window.loadSmartDeck('saved');
        }
    };

    window.activateSavedQuizDefault = function() {
        const sw = (typeof savedWords !== 'undefined') ? savedWords : [];
        if (sw.length >= 2 && typeof window.setSmartQuizSource === 'function') {
            window.setSmartQuizSource('saved');
        }
    };

    window.startGuidedStep = function(stepNum) {
        window.cancelAutoStepTransition();
        if (window.__storyNextTimer) clearTimeout(window.__storyNextTimer);
        if (window.__cardsNextTimer) clearTimeout(window.__cardsNextTimer);

        const savedWord = window.autoSaveCurrentLearnedWord() || 'Thermometer';
        if (stepNum === 3 || stepNum === 4) {
            window.saveCurrentStoryWords();
        }
        updateGuidedBarUI(stepNum, savedWord);

        if (stepNum === 1) {
            if (typeof switchView === 'function') switchView('learn');
        } else if (stepNum === 2) {
            if (typeof switchView === 'function') switchView('story');
            window.generateStoryFromSavedWords(savedWord);
        } else if (stepNum === 3) {
            if (typeof switchView === 'function') switchView('cards');
            window.__savedCardsSeenCount = 0;
            setTimeout(function() { window.activateSavedCardsDeckDefault(); }, 100);
        } else if (stepNum === 4) {
            if (typeof switchView === 'function') switchView('quiz');
            window.__quizMistakesQueue = [];
            window.__quizQuestionsAnswered = 0;
            setTimeout(function() { window.activateSavedQuizDefault(); }, 100);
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

        const quizView = document.getElementById('view-quiz');
        if (quizView && !document.getElementById('quizCompletionBridge')) {
            const bridge3 = document.createElement('div');
            bridge3.id = 'quizCompletionBridge';
            bridge3.style.cssText = 'margin-top:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:#0f172a; border:1px solid #334155; padding:10px 14px; border-radius:10px;';
            bridge3.innerHTML =
                '<span id="quizProgressStatusTxt" style="font-size:12px; color:#94a3b8;">🎯 Saved शब्दों का मूल्यांकन जारी है...</span>' +
                '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
                    '<button class="btn-search" style="background:#0284c7; padding:9px 14px;" onclick="openSavedWordsHandsFreeAudio()">🎧 Audio में सुनें</button>' +
                    '<button class="btn-search" style="background:#059669; padding:9px 14px;" onclick="startNextFreshWordLesson()">📚 नया शब्द सीखें ➔</button>' +
                '</div>';
            quizView.appendChild(bridge3);
        }
    }

    window.openSavedWordsHandsFreeAudio = function() {
        if (typeof openWalkingAudio === 'function') {
            openWalkingAudio();
            setTimeout(function() {
                if (typeof startWalkingTrack === 'function') startWalkingTrack('saved');
            }, 150);
        }
    };

    window.startNextFreshWordLesson = function() {
        const samplePool = ['Benevolent', 'Chronicle', 'Eloquent', 'Credible', 'Spectator', 'Audible', 'Philanthropist', 'Perspective', 'Autograph', 'Harmony'];
        const used = (typeof savedWords !== 'undefined' ? savedWords : []).map(function(s) { return s.word.toLowerCase(); });
        const nextW = samplePool.find(function(w) { return used.indexOf(w.toLowerCase()) === -1; }) || 'Benevolent';
        if (typeof quickSearch === 'function') quickSearch(nextW);
    };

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

    window.onVisualStoryCompleted = function() {
        window.saveCurrentStoryWords();
        const bridge = document.getElementById('storyToCardsBridge');
        if (bridge) {
            bridge.innerHTML =
                '<div style="width:100%; background:#1e1b4b; border:1px solid #10b981; border-radius:10px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
                    '<span style="color:#6ee7b7; font-size:12.5px;">✅ कहानी पूरी हुई और सभी शब्द Saved में जुड़ गए! <strong>1 सेकंड</strong> में ③ स्मार्ट कार्ड्स पर जा रहे हैं...</span>' +
                    '<button class="step-tab" onclick="clearTimeout(window.__storyNextTimer);">यहीं रुकें</button>' +
                '</div>';
        }
        if (window.__storyNextTimer) clearTimeout(window.__storyNextTimer);
        window.__storyNextTimer = setTimeout(function() {
            window.startGuidedStep(3);
        }, 1100);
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

    window.__savedCardsSeenCount = 0;
    const origNextCardFn = window.nextSmartCard;
    if (typeof origNextCardFn === 'function') {
        window.nextSmartCard = function() {
            origNextCardFn();
            const savedBtn = document.getElementById('deckBtn-saved');
            const isSavedDeckActive = savedBtn && savedBtn.classList.contains('active');
            const totalSaved = (typeof savedWords !== 'undefined' && savedWords.length) ? savedWords.length : 1;
            if (isSavedDeckActive) {
                window.__savedCardsSeenCount = (window.__savedCardsSeenCount || 0) + 1;
                if (window.__savedCardsSeenCount >= totalSaved) {
                    const bridge = document.getElementById('cardsToQuizBridge');
                    if (bridge) {
                        bridge.innerHTML =
                            '<div style="width:100%; background:#1e1b4b; border:1px solid #10b981; border-radius:10px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">' +
                                '<span style="color:#6ee7b7; font-size:12.5px;">✅ सभी Saved कार्ड्स पूरे हुए! <strong>1 सेकंड</strong> में ④ त्वरित क्विज़ पर जा रहे हैं...</span>' +
                                '<button class="step-tab" onclick="clearTimeout(window.__cardsNextTimer);">यहीं रुकें</button>' +
                            '</div>';
                    }
                    if (window.__cardsNextTimer) clearTimeout(window.__cardsNextTimer);
                    window.__cardsNextTimer = setTimeout(function() {
                        window.startGuidedStep(4);
                    }, 1100);
                }
            }
        };
    }

    window.__quizMistakesQueue = [];
    window.__quizQuestionsAnswered = 0;
    let quizAutoNextTimer = null;

    function scheduleQuizNextAfterDelay(ms, msgText) {
        if (quizAutoNextTimer) clearTimeout(quizAutoNextTimer);
        window.__qStop = false;
        const stEl = document.getElementById('quizProgressStatusTxt');
        if (stEl && msgText) {
            stEl.innerHTML = msgText + ' <button class="step-tab" style="padding:2px 8px; font-size:11px;" onclick="window.__qStop=true;">यहीं रुकें</button>';
        }
        quizAutoNextTimer = setTimeout(function() {
            const isAudioPlaying = (typeof activeAudio !== 'undefined' && activeAudio && !activeAudio.paused) ||
                                   (window.speechSynthesis && window.speechSynthesis.speaking);
            if (!window.__qStop && !isAudioPlaying) {
                window.nextSmartQuizQuestion();
            }
        }, ms);
    }

    const origSpeakQuizExpFn = window.speakSmartQuizExplanation;
    if (typeof origSpeakQuizExpFn === 'function') {
        window.speakSmartQuizExplanation = function() {
            if (quizAutoNextTimer) clearTimeout(quizAutoNextTimer);
            window.__qStop = true;
            origSpeakQuizExpFn();
            const expCheckLoop = setInterval(function() {
                const isPaused = !!window.__APP_AUDIO_PAUSED;
                const isPlaying = (typeof activeAudio !== 'undefined' && activeAudio && !activeAudio.paused) ||
                                  (window.speechSynthesis && window.speechSynthesis.speaking);
                if (!isPlaying && !isPaused) {
                    clearInterval(expCheckLoop);
                    scheduleQuizNextAfterDelay(1500, '🔊 व्याख्या पूरी हुई! <strong>1.5 सेकंड</strong> में अगला Saved प्रश्न आ रहा है...');
                }
            }, 600);
        };
    }

    const origCheckQuizFn = window.checkSmartQuizOption;
    if (typeof origCheckQuizFn === 'function') {
        window.checkSmartQuizOption = function(btn) {
            const qText = (document.getElementById('smartQText') && document.getElementById('smartQText').innerText.trim()) || '';
            origCheckQuizFn(btn);

            const isWrong = btn && btn.innerHTML && btn.innerHTML.indexOf('❌ गलत') !== -1;
            if (isWrong && qText) {
                const correctBtn = Array.from(document.querySelectorAll('#smartQOptions .quiz-opt')).find(function(b) {
                    return b.innerHTML && b.innerHTML.indexOf('✅ सही') !== -1;
                });
                window.__quizMistakesQueue.push({
                    q: qText,
                    ans: correctBtn ? correctBtn.getAttribute('data-val') : ''
                });
            }

            window.__quizQuestionsAnswered = (window.__quizQuestionsAnswered || 0) + 1;
            const totalSaved = (typeof savedWords !== 'undefined' && savedWords.length) ? savedWords.length : 4;
            const stEl = document.getElementById('quizProgressStatusTxt');
            const isAllDone = (window.__quizQuestionsAnswered >= totalSaved && window.__quizMistakesQueue.length === 0);

            if (quizAutoNextTimer) clearTimeout(quizAutoNextTimer);

            if (isAllDone) {
                if (stEl) {
                    stEl.innerHTML = '<strong style="color:#34d399;">🎉 शाबाश! सभी Saved शब्दों का क्विज़ पूरा हुआ — अब Audio में सुनें या नया शब्द सीखें:</strong>';
                }
            } else if (!isWrong) {
                scheduleQuizNextAfterDelay(2300, '✅ सही उत्तर! <strong>2 सेकंड</strong> में अगला Saved प्रश्न आ रहा है (या <strong>🔊 व्याख्या सुनें</strong> दबाएं)...');
            } else {
                if (stEl) {
                    stEl.innerHTML = '🔁 पहले <strong>🔊 व्याख्या सुनें</strong> (व्याख्या पूरी होते ही अगला प्रश्न आ जाएगा) या <strong>अगला प्रश्न ➡️</strong> दबाएं।';
                }
            }
        };
    }

    const origNextQuizFn = window.nextSmartQuizQuestion;
    if (typeof origNextQuizFn === 'function') {
        window.nextSmartQuizQuestion = function() {
            const totalSaved = (typeof savedWords !== 'undefined' && savedWords.length) ? savedWords.length : 4;
            if (window.__quizQuestionsAnswered >= totalSaved && window.__quizMistakesQueue && window.__quizMistakesQueue.length > 0) {
                const retryItem = window.__quizMistakesQueue.shift();
                if (retryItem && retryItem.q) {
                    origNextQuizFn();
                    document.getElementById('smartQLabel').innerText = '🔁 REPEAT MISTAKE — इस शब्द को फिर से पक्का करें:';
                    document.getElementById('smartQText').innerText = retryItem.q;
                    return;
                }
            }
            origNextQuizFn();
        };
    }

    const origSwitchForCards = window.switchView;
    if (typeof origSwitchForCards === 'function') {
        window.switchView = function(v) {
            origSwitchForCards(v);
            if (v === 'cards') {
                window.__savedCardsSeenCount = 0;
                setTimeout(function() { window.activateSavedCardsDeckDefault(); }, 100);
            } else if (v === 'quiz') {
                window.__quizMistakesQueue = [];
                window.__quizQuestionsAnswered = 0;
                setTimeout(function() { window.activateSavedQuizDefault(); }, 100);
            }
        };
    }

    mountGuidedPathUI();
})();
