(function initVisualStoryPlayerModule() {
    let storyScenes = [];
    let extractedStoryWords = [];
    let storyThemeIdx = 0;

    const CURATED_STORY_THEMES = [
        'Benevolent, Eloquent, Audible, Chronicle',
        'Thermal, Thermostat, Barometer, Hypothermia',
        'Inspect, Spectator, Perspective, Retrospect',
        'Omnipresent, Omniscient, Omnipotent, Panacea'
    ];

    function mountStoryVisualStage() {
        const storySection = document.getElementById('view-story');
        if (!storySection) return;
        const card = storySection.querySelector('.card');
        if (!card) return;

        card.innerHTML =
            '<div class="word-top">' +
                '<div>' +
                    '<h3 style="color:#c084fc;">2. 📖 Story-First Visual & Voice Player</h3>' +
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">पहले 4-Scene विज़ुअल कहानी देखें और सुनें—फिर नीचे निकले हुए Root Words, Synonyms और Antonyms को सीखें।</p>' +
                '</div>' +
                '<button onclick="switchView(\'cards\')" class="step-tab" style="color:#34d399; border-color:#10b981;">3. Smart Cards ➔</button>' +
            '</div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
                '<input type="text" id="storyWordsInput" placeholder="वैकल्पिक: कोई विषय या शब्द लिखें, या सीधे बटन दबाएं..." style="flex:1; min-width:220px; background:#0f172a; border:1px solid #334155; color:white; padding:10px 12px; border-radius:8px; font-size:13px;">' +
                '<button onclick="shuffleRelatedStoryWords()" class="step-tab" title="नया विषय या जुड़ा समूह बदलें">🎲 नया विषय</button>' +
                '<button id="weaveBtn" onclick="generateInteractiveStory()" class="btn-search" style="background:#9333ea;">🎬 विज़ुअल पाठ चलाएं</button>' +
            '</div>' +
            '<div id="visualStoryStage" style="display:none; background:linear-gradient(135deg,#1e1b4b,#0f172a); border:2px solid #6366f1; border-radius:14px; padding:16px; transition:0.3s;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">' +
                    '<span id="sceneBadge" style="background:rgba(99,102,241,0.25); color:#a5b4fc; border:1px solid #6366f1; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:bold;">🎬 Scene 1 / 4</span>' +
                    '<div id="sceneWordTags" style="display:flex; gap:6px; flex-wrap:wrap;"></div>' +
                '</div>' +
                '<div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">' +
                    '<div id="sceneVisualEmoji" style="font-size:52px; background:rgba(255,255,255,0.05); border:1px solid #334155; border-radius:14px; width:84px; height:84px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">📘</div>' +
                    '<div style="flex:1; min-width:220px;">' +
                        '<div id="sceneSubtitle" style="font-size:15.5px; line-height:1.75; color:#ffffff; font-weight:500;"></div>' +
                        '<div id="sceneRootHint" style="font-size:12px; color:#38bdf8; margin-top:6px;"></div>' +
                    '</div>' +
                '</div>' +
                '<div id="sceneProgressDots" style="display:flex; gap:6px; margin-top:12px;"></div>' +
            '</div>' +
            '<div id="storyAudioControls" style="display:none; gap:8px; flex-wrap:wrap;">' +
                '<button onclick="playVisualStoryPlayer()" class="btn-search" style="background:#0284c7;">▶️ Visual + Voice दोहराएं</button>' +
                '<button onclick="stopAllAudio()" class="btn-del">⏹️ Stop</button>' +
            '</div>' +
            '<div id="storyBox" style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:14px; font-size:14.5px; line-height:1.85; color:#e2e8f0; min-height:80px;">' +
                '<span style="color:#64748b;">ऊपर "🎬 विज़ुअल पाठ चलाएं" दबाएं—पहले कहानी चलेगी और फिर नीचे इस पाठ के सभी मुख्य शब्दों की सूची खुलेगी।</span>' +
            '</div>' +
            '<div id="storyWordTooltip" class="story-tooltip"></div>' +
            '<div id="storyExtractedPanel" style="display:none; background:#0f172a; border:1px solid #334155; border-radius:12px; padding:14px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">' +
                    '<strong style="color:#34d399; font-size:13.5px;">🎯 इस विज़ुअल पाठ से निकले शब्द (Extract & Master)</strong>' +
                    '<button onclick="saveAllExtractedWords()" class="step-tab saved-badge">★ सभी शब्द Save करें</button>' +
                '</div>' +
                '<div id="storyExtractedList" class="saved-list"></div>' +
            '</div>';
    }
  
    window.getSmartRelatedStoryWords = function() {
        if (typeof currentWordData !== 'undefined' && currentWordData && currentWordData.related && currentWordData.related.length >= 3) {
            return [currentWordData.word, ...currentWordData.related.slice(0, 3)].join(', ');
        }
        if (typeof savedWords !== 'undefined' && savedWords.length >= 3) {
            return savedWords.slice(-4).map(s => s.word).join(', ');
        }
        return CURATED_STORY_THEMES[storyThemeIdx % CURATED_STORY_THEMES.length];
    };

    window.shuffleRelatedStoryWords = function() {
        storyThemeIdx++;
        const inp = document.getElementById('storyWordsInput');
        if (inp) inp.value = CURATED_STORY_THEMES[storyThemeIdx % CURATED_STORY_THEMES.length];
        window.generateInteractiveStory();
    };

    window.renderStoryScene = function(idx) {
        if (!storyScenes.length) return;
        const s = storyScenes[idx] || storyScenes[0];
        const stage = document.getElementById('visualStoryStage');
        if (stage) stage.style.display = 'block';
        document.getElementById('sceneBadge').innerText = '🎬 Scene ' + (idx + 1) + ' / ' + storyScenes.length;
        document.getElementById('sceneVisualEmoji').innerText = s.emoji || '📘';
        document.getElementById('sceneSubtitle').innerHTML = (s.text || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
            const cleanW = w.trim();
            return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
        });
        document.getElementById('sceneRootHint').innerText = '🌱 ' + (s.root_note || '');
        document.getElementById('sceneWordTags').innerHTML =
            '<span style="background:rgba(99,102,241,0.2); color:#c7d2fe; padding:2px 8px; border-radius:12px; font-size:11px;">🎯 ' + (s.target || '') + '</span>' +
            (s.synonym ? '<span style="background:rgba(16,185,129,0.2); color:#34d399; padding:2px 8px; border-radius:12px; font-size:11px;">🟢 Syn: ' + s.synonym + '</span>' : '') +
            (s.antonym ? '<span style="background:rgba(244,63,94,0.2); color:#fb7185; padding:2px 8px; border-radius:12px; font-size:11px;">🔴 Ant: ' + s.antonym + '</span>' : '');
        document.getElementById('sceneProgressDots').innerHTML = storyScenes.map((_, i) =>
            '<div onclick="renderStoryScene(' + i + ')" style="flex:1; height:6px; border-radius:4px; cursor:pointer; background:' + (i === idx ? '#38bdf8' : '#334155') + ';"></div>'
        ).join('');
    };

    function renderExtractedStoryPanel() {
        const panel = document.getElementById('storyExtractedPanel');
        const list = document.getElementById('storyExtractedList');
        if (!extractedStoryWords.length) { panel.style.display = 'none'; return; }
        panel.style.display = 'block';
        list.innerHTML = extractedStoryWords.map(item => {
            const badgeColor = item.role === 'Synonym' ? '#34d399' : item.role === 'Antonym' ? '#fb7185' : '#a5b4fc';
            const badgeLabel = item.role === 'Synonym' ? '🟢 Synonym' : item.role === 'Antonym' ? '🔴 Antonym' : '🎯 Core Root';
            const safeW = (item.word || '').replace(/'/g, '');
            return '<div class="saved-item"><div style="flex:1; cursor:pointer;" onclick="quickSearch(\'' + safeW + '\')">' +
                '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;"><strong style="color:white; font-size:14px; text-transform:capitalize;">' + item.word + '</strong>' +
                '<span style="font-size:10px; color:' + badgeColor + '; border:1px solid ' + badgeColor + '; padding:1px 6px; border-radius:10px;">' + badgeLabel + '</span></div>' +
                '<div style="color:#34d399; font-size:12px; margin-top:2px;">' + (item.hindi || '') + '</div>' +
                '<span style="display:block; font-size:11px; color:#94a3b8; margin-top:2px;">🌱 ' + (item.root || '') + '</span></div>' +
                '<button class="mini-spk" onclick="speakPlainText(\'' + safeW + '\')">🔊</button>' +
                '<button class="chip" onclick="quickSearch(\'' + safeW + '\')">Roots देखें ➔</button></div>';
        }).join('');
    }

    window.saveAllExtractedWords = function() {
        if (typeof savedWords === 'undefined') return;
        extractedStoryWords.forEach(item => {
            if (item.word && !savedWords.some(s => s.word.toLowerCase() === item.word.toLowerCase())) {
                savedWords.push({ word: item.word, hindi: item.hindi || '', personalSentence: '', fullData: null });
            }
        });
        localStorage.setItem('wordroot_saved', JSON.stringify(savedWords));
        if (typeof updateSavedUI === 'function') updateSavedUI();
        const btn = event.target;
        btn.innerText = '✅ सभी शब्द Saved में जुड़ गए!';
        setTimeout(() => { btn.innerText = '★ सभी शब्द Save करें'; }, 1800);
    };
    window.generateInteractiveStory = async function() {
        if (typeof stopAllAudio === 'function') stopAllAudio();
        const inp = document.getElementById('storyWordsInput');
        const userInp = inp ? inp.value.trim() : '';
        const seedWords = userInp || window.getSmartRelatedStoryWords();
        const btn = document.getElementById('weaveBtn');
        const box = document.getElementById('storyBox');
        const tip = document.getElementById('storyWordTooltip');
        const audioCtrl = document.getElementById('storyAudioControls');
        if (tip) tip.style.display = 'none';
        if (audioCtrl) audioCtrl.style.display = 'none';
        const stage = document.getElementById('visualStoryStage');
        if (stage) stage.style.display = 'none';
        const extPanel = document.getElementById('storyExtractedPanel');
        if (extPanel) extPanel.style.display = 'none';
        if (btn) btn.disabled = true;
        box.innerHTML = '<p style="color:#c084fc; text-align:center;">⏳ 4-Scene विज़ुअल कहानी और उससे जुड़े शब्द (Root + Synonym + Antonym) तैयार हो रहे हैं...</p>';

        const prompt = 'Create a 4-scene learning-first Hindi story (Devanagari script) inspired by: ' + seedWords + '. ' +
            'In EACH scene, naturally embed 1 core English word along with 1 practical English SYNONYM and 1 English ANTONYM, wrapped in **word**. ' +
            'Also return "extracted" array listing all key English words used in the story with their role ("Core", "Synonym", or "Antonym"), root breakdown (no Greek symbols), and Hindi meaning. ' +
            'Return ONLY valid JSON without markdown: ' +
            '{"scenes": [{"emoji": "👑", "target": "Benevolent", "synonym": "Altruistic", "antonym": "Malevolent", "root_note": "Bene (अच्छा) + Vol (इच्छा) vs Mal (बुरा)", "text": "राजा अत्यंत **benevolent** और **altruistic** था, जबकि उसका मंत्री **malevolent** था।"}], ' +
            '"extracted": [{"word": "Benevolent", "role": "Core", "root": "Bene (अच्छा) + Vol (इच्छा)", "hindi": "दयालु / परोपकारी"}, {"word": "Altruistic", "role": "Synonym", "root": "Alter (अन्य)", "hindi": "परोपकारी"}, {"word": "Malevolent", "role": "Antonym", "root": "Mal (बुरा) + Vol (इच्छा)", "hindi": "द्वेषपूर्ण"}]}';

        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: seedWords, prompt: prompt })
            });
            const result = await res.json();
            const parsed = safeParseJSON(result.candidates[0].content.parts[0].text);
            storyScenes = parsed.scenes || [];
            extractedStoryWords = parsed.extracted || [];
            window.storyGlossary = {};
            extractedStoryWords.forEach(e => { if (e.word) window.storyGlossary[e.word.toLowerCase()] = { root: e.root, hindi: e.hindi }; });

            if (storyScenes.length) {
                window.renderStoryScene(0);
                box.innerHTML = storyScenes.map((s, i) =>
                    '<div style="margin-bottom:8px; padding-bottom:6px; border-bottom:1px solid #1e293b;">' +
                    '<strong style="color:#818cf8; font-size:12px;">Scene ' + (i + 1) + ':</strong> ' +
                    (s.text || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
                        const cleanW = w.trim();
                        return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
                    }) + '</div>'
                ).join('');
                if (audioCtrl) audioCtrl.style.display = 'flex';
                renderExtractedStoryPanel();
                if (typeof dailyGoals !== 'undefined' && typeof saveGoals === 'function') {
                    dailyGoals.story++;
                    saveGoals();
                }
                window.playVisualStoryPlayer();
            }
        } catch (e) {
            box.innerHTML = '<span style="color:#fb7185;">विज़ुअल पाठ बनाने में त्रुटि हुई, कृपया पुनः प्रयास करें।</span>';
        } finally {
            if (btn) btn.disabled = false;
        }
    };

    window.playVisualStoryPlayer = function() {
        if (!storyScenes.length) return;
        if (typeof stopAllAudio === 'function') stopAllAudio();
        let idx = 0;
        function playSceneStep() {
            if (idx >= storyScenes.length) return;
            window.renderStoryScene(idx);
            const cleanText = (storyScenes[idx].text || '').replace(/\*\*/g, '').trim();
            playTeacherClips([{ text: cleanText, pause: 800 }], function() {
                idx++;
                playSceneStep();
            });
        }
        playSceneStep();
    };

    window.showStoryWordInfo = function(word) {
        if (typeof speakPlainText === 'function') speakPlainText(word);
        const tip = document.getElementById('storyWordTooltip');
        if (!tip) return;
        const g = window.storyGlossary || {};
        const key = Object.keys(g).find(k => k.toLowerCase() === word.toLowerCase());
        const info = key ? g[key] : null;
        tip.style.display = 'block';
        tip.innerHTML = info
            ? '💡 <strong style="color:#fde047; font-size:15px;">' + word + '</strong> &nbsp;|&nbsp; 🌱 <strong>Root:</strong> ' + info.root + ' &nbsp;|&nbsp; 🇮🇳 <strong>अर्थ:</strong> ' + info.hindi + ' &nbsp;<button class="chip" onclick="quickSearch(\'' + word + '\')">पूरा विश्लेषण ➔</button>'
            : '💡 <strong style="color:#fde047;">' + word + '</strong> — पूरा विवरण देखने के लिए <button class="chip" onclick="quickSearch(\'' + word + '\')">Learn में खोलें ➔</button>';
    };

    mountStoryVisualStage();
})();
  
