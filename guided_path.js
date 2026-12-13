(function initGuidedMasteryLoop() {
    const GUIDED_SEQ_KEY = 'wordroot_guided_sequence_v1';

    function getSavedWordsList() {
        try { return JSON.parse(localStorage.getItem('wordroot_saved_words') || '[]'); } catch (e) { return []; }
    }

    function autoSaveLearnedWord(wordObj) {
        if (!wordObj || !wordObj.word) return;
        const cleanW = String(wordObj.word).trim();
        let saved = getSavedWordsList();
        const exists = saved.some(function(item) {
            return String(item.word || item).toLowerCase() === cleanW.toLowerCase();
        });
        if (!exists) {
            saved.push({
                word: cleanW,
                pron: wordObj.hindi_pron || wordObj.pron || '',
                hindi: wordObj.hindi_meaning || wordObj.hindi || '',
                root: wordObj.root_formula || wordObj.root || '',
                example: wordObj.example || '',
                savedAt: Date.now()
            });
            try { localStorage.setItem('wordroot_saved_words', JSON.stringify(saved)); } catch (e) {}
            if (typeof updateSavedCount === 'function') updateSavedCount();
        }
    }

    window.startGuidedStep = function(stepNum) {
        const curWord = (document.getElementById('displayWord') && document.getElementById('displayWord').innerText.trim()) || 'Thermometer';
        const curMean = (document.getElementById('hindiMeaning') && document.getElementById('hindiMeaning').innerText.trim()) || '';
        const curPron = (document.getElementById('hindiPron') && document.getElementById('hindiPron').innerText.trim()) || '';
        const curEx = (document.getElementById('exampleSentence') && document.getElementById('exampleSentence').innerText.trim()) || '';

        localStorage.setItem(GUIDED_SEQ_KEY, JSON.stringify({
            word: curWord,
            hindi: curMean,
            pron: curPron,
            example: curEx,
            step: stepNum
        }));
        updateGuidedBarUI(stepNum, curWord);

        if (stepNum === 1) {
            if (typeof switchView === 'function') switchView('learn');
        } else if (stepNum === 2) {
            if (typeof switchView === 'function') switchView('story');
            const storyInp = document.getElementById('storyWordInput');
            if (storyInp) storyInp.value = curWord;
        } else if (stepNum === 3) {
            if (typeof switchView === 'function') switchView('cards');
        } else if (stepNum === 4) {
            autoSaveLearnedWord({ word: curWord, hindi: curMean, pron: curPron, example: curEx });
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
            strip.style.cssText = 'background:#1e293b; border:1px solid #334155; border-radius:12px; padding:10px 14px; margin-bottom:12px; display:flex; flex-direction:column; gap:8px;';
            strip.innerHTML =
                '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">' +
                    '<span style="font-size:12px; color:#fbbf24; font-weight:700;">🎯 4-Step Guided Learning Path: <strong id="guidedCurrentWordLbl" style="color:#38bdf8;">Thermometer</strong></span>' +
                    '<span style="font-size:11px; color:#6ee7b7;">(पूरा होते ही Saved Library व Audio में जुड़ेगा)</span>' +
                '</div>' +
                '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
                    '<button id="gStepBtn-1" onclick="startGuidedStep(1)" style="flex:1; min-width:110px; padding:7px 10px; border-radius:8px; border:1px solid #818cf8; background:#4f46e5; color:#fff; font-size:12px; font-weight:600; cursor:pointer;">① शब्द व Root</button>' +
                    '<button id="gStepBtn-2" onclick="startGuidedStep(2)" style="flex:1; min-width:110px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#94a3b8; font-size:12px; font-weight:600; cursor:pointer;">② कहानी प्रयोग ➔</button>' +
                    '<button id="gStepBtn-3" onclick="startGuidedStep(3)" style="flex:1; min-width:110px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#94a3b8; font-size:12px; font-weight:600; cursor:pointer;">③ स्मार्ट कार्ड्स ➔</button>' +
                    '<button id="gStepBtn-4" onclick="startGuidedStep(4)" style="flex:1; min-width:110px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#94a3b8; font-size:12px; font-weight:600; cursor:pointer;">④ त्वरित क्विज़ ➔</button>' +
                '</div>';
            const mainCard = learnView.querySelector('.main-card');
            if (mainCard) learnView.insertBefore(strip, mainCard);
        }

        const famBox = document.querySelector('#view-learn .family-box');
        if (famBox && !document.getElementById('toggleFamRevealBtn')) {
            const famChips = famBox.querySelector('.family-chips') || famBox.querySelector('div:nth-child(2)');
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
            bridge1.style.cssText = 'margin-top:12px; display:flex; justify-content:flex-end;';
            bridge1.innerHTML = '<button class="btn-search" style="background:#4f46e5; padding:10px 16px;" onclick="startGuidedStep(3)">③ इस पाठ के स्मार्ट कार्ड्स खेलें ➔</button>';
            storyView.appendChild(bridge1);
        }

        const cardsView = document.getElementById('view-cards');
        if (cardsView && !document.getElementById('cardsToQuizBridge')) {
            const bridge2 = document.createElement('div');
            bridge2.id = 'cardsToQuizBridge';
            bridge2.style.cssText = 'margin-top:12px; display:flex; justify-content:flex-end;';
            bridge2.innerHTML = '<button class="btn-search" style="background:#059669; padding:10px 16px;" onclick="startGuidedStep(4)">④ इस पाठ का क्विज़ दें और Saved Library में जोड़ें ➔</button>';
            cardsView.appendChild(bridge2);
        }
    }

    if (typeof window.renderWordData === 'function') {
        const origRenderForPath = window.renderWordData;
        window.renderWordData = function(data) {
            origRenderForPath(data);
            if (data && data.word) {
                updateGuidedBarUI(1, data.word);
            }
        };
    }

    mountGuidedPathUI();
})();

