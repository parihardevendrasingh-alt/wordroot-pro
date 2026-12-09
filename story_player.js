(function initVisualStoryPlayerModule() {
    let storyScenes = [];
    let extractedStoryWords = [];
    let currentStoryMeta = null;

    function getAnimatedSceneSVG(type) {
        if (type === 'balance') {
            return '<svg viewBox="0 0 220 90" width="100%" height="90">' +
                '<line x1="110" y1="14" x2="110" y2="78" stroke="#818cf8" stroke-width="3"/>' +
                '<polygon points="90,78 130,78 110,66" fill="#6366f1"/>' +
                '<g><animateTransform attributeName="transform" type="rotate" values="-6 110 24; 6 110 24; -6 110 24" dur="3.5s" repeatCount="indefinite"/>' +
                '<line x1="45" y1="24" x2="175" y2="24" stroke="#38bdf8" stroke-width="3"/>' +
                '<circle cx="45" cy="44" r="14" fill="rgba(52,211,153,0.25)" stroke="#34d399" stroke-width="2"/>' +
                '<text x="45" y="48" text-anchor="middle" fill="#34d399" font-size="11" font-weight="bold">सत्य</text>' +
                '<circle cx="175" cy="44" r="14" fill="rgba(251,113,133,0.25)" stroke="#fb7185" stroke-width="2"/>' +
                '<text x="175" y="48" text-anchor="middle" fill="#fb7185" font-size="11" font-weight="bold">असत्य</text></g></svg>';
        }
        if (type === 'wisdom') {
            return '<svg viewBox="0 0 220 90" width="100%" height="90">' +
                '<circle cx="110" cy="38" r="24" fill="rgba(251,191,36,0.18)"><animate attributeName="r" values="20;30;20" dur="2.8s" repeatCount="indefinite"/></circle>' +
                '<path d="M98,42 Q110,16 122,42 Z" fill="#fbbf24"><animate attributeName="opacity" values="0.75;1;0.75" dur="1.6s" repeatCount="indefinite"/></path>' +
                '<rect x="92" y="46" width="36" height="12" rx="4" fill="#d97706"/>' +
                '<line x1="65" y1="70" x2="155" y2="70" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 4"/></svg>';
        }
        if (type === 'nature') {
            return '<svg viewBox="0 0 220 90" width="100%" height="90">' +
                '<line x1="30" y1="74" x2="190" y2="74" stroke="#34d399" stroke-width="2"/>' +
                '<line x1="110" y1="74" x2="110" y2="34" stroke="#10b981" stroke-width="3"/>' +
                '<ellipse cx="94" cy="48" rx="14" ry="7" fill="#34d399" transform="rotate(-25 94 48)"><animateTransform attributeName="transform" type="rotate" values="-28 110 48; -20 110 48; -28 110 48" dur="3s" repeatCount="indefinite"/></ellipse>' +
                '<ellipse cx="126" cy="40" rx="14" ry="7" fill="#6ee7b7" transform="rotate(25 126 40)"><animateTransform attributeName="transform" type="rotate" values="28 110 40; 20 110 40; 28 110 40" dur="3s" repeatCount="indefinite"/></ellipse>' +
                '<circle cx="172" cy="22" r="10" fill="#fbbf24"><animate attributeName="r" values="9;12;9" dur="3s" repeatCount="indefinite"/></circle></svg>';
        }
        return '<svg viewBox="0 0 220 90" width="100%" height="90">' +
            '<path d="M25,65 Q110,20 195,65" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6 4"/>' +
            '<circle cx="40" cy="58" r="7" fill="#34d399"><animate attributeName="cx" values="40;180;40" dur="7s" repeatCount="indefinite"/><animate attributeName="cy" values="58;42;58" dur="7s" repeatCount="indefinite"/></circle>' +
            '<polygon points="180,46 180,66 196,56" fill="#a5b4fc"/></svg>';
    }

    function mountStoryVisualStage() {
        const storySection = document.getElementById('view-story');
        if (!storySection) return;
        const card = storySection.querySelector('.card');
        if (!card) return;

        card.innerHTML =
            '<div class="word-top">' +
                '<div>' +
                    '<h3 style="color:#c084fc;">2. 📖 Bilingual Moral Visual Story & Dictionary Engine</h3>' +
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">3.42 लाख डिक्शनरी के तीनों स्तरों (Easy • Medium • Advanced) के शब्दों से बनी सार्थक नैतिक कहानी—हिंदी और अंग्रेजी दोनों में।</p>' +
                '</div>' +
                '<button onclick="switchView(\'cards\')" class="step-tab" style="color:#34d399; border-color:#10b981;">3. Smart Cards ➔</button>' +
            '</div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
                '<input type="text" id="storyWordsInput" placeholder="वैकल्पिक: कोई विषय या शब्द लिखें, या खाली छोड़कर नई नैतिक कहानी चलाएं..." style="flex:1; min-width:220px; background:#0f172a; border:1px solid #334155; color:white; padding:10px 12px; border-radius:8px; font-size:13px;">' +
                '<button id="weaveBtn" onclick="generateInteractiveStory()" class="btn-search" style="background:#9333ea;">🎬 नई नैतिक कहानी बनाएं</button>' +
            '</div>' +
            '<div id="visualStoryStage" style="display:none; background:linear-gradient(135deg,#1e1b4b,#0f172a); border:2px solid #6366f1; border-radius:14px; padding:16px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap;">' +
                    '<span id="storyTitleHeader" style="color:#fde047; font-weight:bold; font-size:14px;"></span>' +
                    '<span id="sceneBadge" style="background:rgba(99,102,241,0.25); color:#a5b4fc; border:1px solid #6366f1; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:bold;">🎬 Scene 1 / 4</span>' +
                '</div>' +
                '<div id="sceneAnimatedCanvas" style="background:rgba(15,23,42,0.75); border:1px solid #334155; border-radius:10px; padding:6px; margin-bottom:10px;"></div>' +
                '<div id="sceneSubtitleHi" style="font-size:15px; line-height:1.75; color:#ffffff; font-weight:500;"></div>' +
                '<div id="sceneSubtitleEn" style="font-size:13.5px; line-height:1.65; color:#93c5fd; margin-top:4px; font-style:italic;"></div>' +
                '<div id="sceneRootHint" style="font-size:12px; color:#34d399; margin-top:6px;"></div>' +
                '<div id="sceneProgressDots" style="display:flex; gap:6px; margin-top:12px;"></div>' +
            '</div>' +
            '<div id="storyAudioControls" style="display:none; gap:8px; flex-wrap:wrap;">' +
                '<button onclick="playVisualStoryPlayer(\'hi\')" class="btn-search" style="background:#0284c7;">▶️ हिंदी में सुनें</button>' +
                '<button onclick="playVisualStoryPlayer(\'en\')" class="btn-search" style="background:#059669;">▶️ English में सुनें</button>' +
                '<button onclick="stopAllAudio()" class="btn-del">⏹️ Stop</button>' +
            '</div>' +
            '<div id="storyBox" style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:14px; font-size:14px; line-height:1.8; color:#e2e8f0; min-height:80px;">' +
                '<span style="color:#64748b;">ऊपर "🎬 नई नैतिक कहानी बनाएं" दबाएं—प्रत्येक वाक्य हिंदी और अंग्रेजी दोनों में दिखेगा, और नीचे इस कहानी के सभी शब्द सीखने के लिए उपलब्ध होंगे।</span>' +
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
    window.renderStoryScene = function(idx) {
        if (!storyScenes.length) return;
        const s = storyScenes[idx] || storyScenes[0];
        const stage = document.getElementById('visualStoryStage');
        if (stage) stage.style.display = 'block';
        if (currentStoryMeta) {
            document.getElementById('storyTitleHeader').innerText = '📜 ' + currentStoryMeta.title_hi + ' (' + currentStoryMeta.title_en + ')';
        }
        document.getElementById('sceneBadge').innerText = '🎬 Scene ' + (idx + 1) + ' / ' + storyScenes.length;
        document.getElementById('sceneAnimatedCanvas').innerHTML = getAnimatedSceneSVG(s.visual_type || 'journey');
        document.getElementById('sceneSubtitleHi').innerHTML = (s.hi || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
            const cleanW = w.trim();
            return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
        });
        document.getElementById('sceneSubtitleEn').innerHTML = (s.en || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
            const cleanW = w.trim();
            return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
        });
        document.getElementById('sceneRootHint').innerText = '🌱 ' + (s.root_note || '');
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
            const badgeLabel = item.role === 'Synonym' ? '🟢 Synonym' : item.role === 'Antonym' ? '🔴 Antonym' : '🎯 Core';
            const lvlBadge = item.level ? '<span style="font-size:10px; color:#fbbf24; background:rgba(245,158,11,0.15); padding:1px 6px; border-radius:8px;">' + item.level + '</span>' : '';
            const safeW = (item.word || '').replace(/'/g, '');
            return '<div class="saved-item"><div style="flex:1; cursor:pointer;" onclick="quickSearch(\'' + safeW + '\')">' +
                '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;"><strong style="color:white; font-size:14px; text-transform:capitalize;">' + item.word + '</strong>' +
                lvlBadge + '<span style="font-size:10px; color:' + badgeColor + '; border:1px solid ' + badgeColor + '; padding:1px 6px; border-radius:10px;">' + badgeLabel + '</span></div>' +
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
        const userWords = inp ? inp.value.trim() : '';
        const btn = document.getElementById('weaveBtn');
        const box = document.getElementById('storyBox');
        const tip = document.getElementById('storyWordTooltip');
        const audioCtrl = document.getElementById('storyAudioControls');
        if (tip) tip.style.display = 'none';
        if (audioCtrl) audioCtrl.style.display = 'none';
        document.getElementById('visualStoryStage').style.display = 'none';
        document.getElementById('storyExtractedPanel').style.display = 'none';
        if (btn) btn.disabled = true;
        box.innerHTML = '<p style="color:#c084fc; text-align:center;">⏳ 3.42 लाख डिक्शनरी के तीनों स्तरों के शब्दों से एक नई नैतिक कहानी (हिंदी + अंग्रेजी) तैयार हो रही है...</p>';

        let usedThemes = [];
        try { usedThemes = JSON.parse(localStorage.getItem('wordroot_used_themes') || '[]'); } catch (e) {}

        try {
            const res = await fetch('/api/moral_story', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ words: userWords, used_themes: usedThemes })
            });
            const data = await res.json();
            storyScenes = data.scenes || [];
            extractedStoryWords = data.extracted || [];
            currentStoryMeta = data;
            if (data.theme_id && !usedThemes.includes(data.theme_id)) {
                usedThemes.push(data.theme_id);
                localStorage.setItem('wordroot_used_themes', JSON.stringify(usedThemes.slice(-30)));
            }
            window.storyGlossary = {};
            extractedStoryWords.forEach(e => { if (e.word) window.storyGlossary[e.word.toLowerCase()] = { root: e.root, hindi: e.hindi }; });

            if (storyScenes.length) {
                window.renderStoryScene(0);
                const formatSentence = (txt) => (txt || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
                    const cleanW = w.trim();
                    return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
                });
                box.innerHTML =
                    '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #334155;">' +
                    '<strong style="color:#fde047; font-size:15px;">📜 ' + (data.title_hi || '') + ' — ' + (data.title_en || '') + '</strong></div>' +
                    storyScenes.map((s, i) =>
                        '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #1e293b;">' +
                        '<div style="color:#f8fafc; font-size:14.5px;"><strong style="color:#818cf8; font-size:12px;">[' + (i + 1) + ']</strong> ' + formatSentence(s.hi) + '</div>' +
                        '<div style="color:#93c5fd; font-size:13.5px; margin-top:3px; font-style:italic;">' + formatSentence(s.en) + '</div></div>'
                    ).join('') +
                    (data.moral_hi ? '<div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); padding:9px 12px; border-radius:8px; margin-top:6px;">' +
                    '<div style="color:#34d399; font-weight:bold; font-size:13px;">💡 नैतिक शिक्षा: ' + data.moral_hi + '</div>' +
                    '<div style="color:#6ee7b7; font-size:12.5px; font-style:italic; margin-top:2px;">Moral: ' + (data.moral_en || '') + '</div></div>' : '');
                if (audioCtrl) audioCtrl.style.display = 'flex';
                renderExtractedStoryPanel();
                if (typeof dailyGoals !== 'undefined' && typeof saveGoals === 'function') { dailyGoals.story++; saveGoals(); }
                window.playVisualStoryPlayer('hi');
            } else {
                box.innerHTML = '<span style="color:#fb7185;">कहानी तैयार नहीं हो सकी, कृपया पुनः प्रयास करें।</span>';
            }
        } catch (e) {
            box.innerHTML = '<span style="color:#fb7185;">कहानी बनाने में त्रुटि हुई, कृपया पुनः प्रयास करें।</span>';
        } finally {
            if (btn) btn.disabled = false;
        }
    };

    window.playVisualStoryPlayer = function(lang) {
        if (!storyScenes.length) return;
        if (typeof stopAllAudio === 'function') stopAllAudio();
        let idx = 0;
        function playSceneStep() {
            if (idx >= storyScenes.length) return;
            window.renderStoryScene(idx);
            const rawText = lang === 'en' ? (storyScenes[idx].en || '') : (storyScenes[idx].hi || '');
            const cleanText = rawText.replace(/\*\*/g, '').trim();
            playTeacherClips([{ text: cleanText, pause: 850 }], function() {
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
    window.renderStoryScene = function(idx) {
        if (!storyScenes.length) return;
        const s = storyScenes[idx] || storyScenes[0];
        const stage = document.getElementById('visualStoryStage');
        if (stage) stage.style.display = 'block';
        if (currentStoryMeta) {
            document.getElementById('storyTitleHeader').innerText = '📜 ' + currentStoryMeta.title_hi + ' (' + currentStoryMeta.title_en + ')';
        }
        document.getElementById('sceneBadge').innerText = '🎬 Scene ' + (idx + 1) + ' / ' + storyScenes.length;
        document.getElementById('sceneAnimatedCanvas').innerHTML = getAnimatedSceneSVG(s.visual_type || 'journey');
        document.getElementById('sceneSubtitleHi').innerHTML = (s.hi || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
            const cleanW = w.trim();
            return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
        });
        document.getElementById('sceneSubtitleEn').innerHTML = (s.en || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
            const cleanW = w.trim();
            return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
        });
        document.getElementById('sceneRootHint').innerText = '🌱 ' + (s.root_note || '');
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
            const badgeLabel = item.role === 'Synonym' ? '🟢 Synonym' : item.role === 'Antonym' ? '🔴 Antonym' : '🎯 Core';
            const lvlBadge = item.level ? '<span style="font-size:10px; color:#fbbf24; background:rgba(245,158,11,0.15); padding:1px 6px; border-radius:8px;">' + item.level + '</span>' : '';
            const safeW = (item.word || '').replace(/'/g, '');
            return '<div class="saved-item"><div style="flex:1; cursor:pointer;" onclick="quickSearch(\'' + safeW + '\')">' +
                '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;"><strong style="color:white; font-size:14px; text-transform:capitalize;">' + item.word + '</strong>' +
                lvlBadge + '<span style="font-size:10px; color:' + badgeColor + '; border:1px solid ' + badgeColor + '; padding:1px 6px; border-radius:10px;">' + badgeLabel + '</span></div>' +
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
        const userWords = inp ? inp.value.trim() : '';
        const btn = document.getElementById('weaveBtn');
        const box = document.getElementById('storyBox');
        const tip = document.getElementById('storyWordTooltip');
        const audioCtrl = document.getElementById('storyAudioControls');
        if (tip) tip.style.display = 'none';
        if (audioCtrl) audioCtrl.style.display = 'none';
        document.getElementById('visualStoryStage').style.display = 'none';
        document.getElementById('storyExtractedPanel').style.display = 'none';
        if (btn) btn.disabled = true;
        box.innerHTML = '<p style="color:#c084fc; text-align:center;">⏳ 3.42 लाख डिक्शनरी के तीनों स्तरों के शब्दों से एक नई नैतिक कहानी (हिंदी + अंग्रेजी) तैयार हो रही है...</p>';

        let usedThemes = [];
        try { usedThemes = JSON.parse(localStorage.getItem('wordroot_used_themes') || '[]'); } catch (e) {}

        try {
            const res = await fetch('/api/moral_story', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ words: userWords, used_themes: usedThemes })
            });
            const data = await res.json();
            storyScenes = data.scenes || [];
            extractedStoryWords = data.extracted || [];
            currentStoryMeta = data;
            if (data.theme_id && !usedThemes.includes(data.theme_id)) {
                usedThemes.push(data.theme_id);
                localStorage.setItem('wordroot_used_themes', JSON.stringify(usedThemes.slice(-30)));
            }
            window.storyGlossary = {};
            extractedStoryWords.forEach(e => { if (e.word) window.storyGlossary[e.word.toLowerCase()] = { root: e.root, hindi: e.hindi }; });

            if (storyScenes.length) {
                window.renderStoryScene(0);
                const formatSentence = (txt) => (txt || '').replace(/\*\*(.*?)\*\*/g, function(_, w) {
                    const cleanW = w.trim();
                    return '<span class="highlight-word" onclick="showStoryWordInfo(\'' + cleanW.replace(/'/g, '') + '\')">' + cleanW + '</span>';
                });
                box.innerHTML =
                    '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #334155;">' +
                    '<strong style="color:#fde047; font-size:15px;">📜 ' + (data.title_hi || '') + ' — ' + (data.title_en || '') + '</strong></div>' +
                    storyScenes.map((s, i) =>
                        '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #1e293b;">' +
                        '<div style="color:#f8fafc; font-size:14.5px;"><strong style="color:#818cf8; font-size:12px;">[' + (i + 1) + ']</strong> ' + formatSentence(s.hi) + '</div>' +
                        '<div style="color:#93c5fd; font-size:13.5px; margin-top:3px; font-style:italic;">' + formatSentence(s.en) + '</div></div>'
                    ).join('') +
                    (data.moral_hi ? '<div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); padding:9px 12px; border-radius:8px; margin-top:6px;">' +
                    '<div style="color:#34d399; font-weight:bold; font-size:13px;">💡 नैतिक शिक्षा: ' + data.moral_hi + '</div>' +
                    '<div style="color:#6ee7b7; font-size:12.5px; font-style:italic; margin-top:2px;">Moral: ' + (data.moral_en || '') + '</div></div>' : '');
                if (audioCtrl) audioCtrl.style.display = 'flex';
                renderExtractedStoryPanel();
                if (typeof dailyGoals !== 'undefined' && typeof saveGoals === 'function') { dailyGoals.story++; saveGoals(); }
                window.playVisualStoryPlayer('hi');
            } else {
                box.innerHTML = '<span style="color:#fb7185;">कहानी तैयार नहीं हो सकी, कृपया पुनः प्रयास करें।</span>';
            }
        } catch (e) {
            box.innerHTML = '<span style="color:#fb7185;">कहानी बनाने में त्रुटि हुई, कृपया पुनः प्रयास करें।</span>';
        } finally {
            if (btn) btn.disabled = false;
        }
    };

    window.playVisualStoryPlayer = function(lang) {
        if (!storyScenes.length) return;
        if (typeof stopAllAudio === 'function') stopAllAudio();
        let idx = 0;
        function playSceneStep() {
            if (idx >= storyScenes.length) return;
            window.renderStoryScene(idx);
            const rawText = lang === 'en' ? (storyScenes[idx].en || '') : (storyScenes[idx].hi || '');
            const cleanText = rawText.replace(/\*\*/g, '').trim();
            playTeacherClips([{ text: cleanText, pause: 850 }], function() {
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
