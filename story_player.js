(function initCuratedStoryPlayer() {
    let storyScenes = [];
    let extractedWords = [];
    let currentMeta = null;
    let storyCursor = 0;
    let sceneWordTimers = [];

    function esc(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function clearWordTimers() {
        sceneWordTimers.forEach(function(t) { clearTimeout(t); });
        sceneWordTimers = [];
    }

    function getWordVisualCardSVG(word, role) {
        const w = (word || '').toLowerCase();
        const themeColor = role === 'Synonym' ? '#34d399' : role === 'Antonym' ? '#fb7185' : '#38bdf8';
        const visuals = {
            intricate: "<circle cx='42' cy='42' r='16' fill='none' stroke='#38bdf8' stroke-width='3' stroke-dasharray='5 3'><animateTransform attributeName='transform' type='rotate' from='0 42 42' to='360 42 42' dur='5s' repeatCount='indefinite'/></circle><circle cx='66' cy='54' r='11' fill='none' stroke='#fbbf24' stroke-width='2.5' stroke-dasharray='4 2'><animateTransform attributeName='transform' type='rotate' from='360 66 54' to='0 66 54' dur='4s' repeatCount='indefinite'/></circle>",
            persevere: "<polygon points='20,74 52,24 84,74' fill='#1e293b' stroke='#38bdf8' stroke-width='2'/><circle cx='52' cy='22' r='6' fill='#fbbf24'><animate attributeName='r' values='5;8;5' dur='2s' repeatCount='indefinite'/></circle>",
            fragile: "<rect x='34' y='24' width='36' height='46' rx='4' fill='rgba(251,113,133,0.15)' stroke='#fb7185' stroke-width='2'/><polyline points='52,24 46,42 56,52 48,70' fill='none' stroke='#fde047' stroke-width='2'/>",
            hasty: "<polygon points='28,48 56,28 56,42 78,42 50,68 50,52' fill='#fb7185'><animate attributeName='opacity' values='0.5;1;0.5' dur='1s' repeatCount='indefinite'/></polygon>",
            meticulous: "<circle cx='48' cy='46' r='20' fill='none' stroke='#34d399' stroke-width='2.5'/><circle cx='48' cy='46' r='6' fill='#fde047'/><line x1='63' y1='61' x2='78' y2='76' stroke='#34d399' stroke-width='4' stroke-linecap='round'/>",
            harmony: "<path d='M20,48 Q36,26 52,48 T84,48' fill='none' stroke='#34d399' stroke-width='3'/><path d='M20,56 Q36,34 52,56 T84,56' fill='none' stroke='#38bdf8' stroke-width='2'/>",
            exemplary: "<polygon points='52,20 60,40 82,42 65,56 70,76 52,65 34,76 39,56 22,42 44,40' fill='#fbbf24'/>",
            benevolent: "<circle cx='52' cy='44' r='22' fill='rgba(251,191,36,0.2)' stroke='#fbbf24' stroke-width='2'/><path d='M38,48 Q52,66 66,48' fill='none' stroke='#34d399' stroke-width='3'/>",
            integrity: "<path d='M52,20 L76,30 L76,52 Q76,70 52,78 Q28,70 28,52 L28,30 Z' fill='rgba(56,189,248,0.2)' stroke='#38bdf8' stroke-width='2.5'/><polyline points='42,48 50,56 64,40' fill='none' stroke='#34d399' stroke-width='3'/>",
            deceit: "<circle cx='42' cy='46' r='16' fill='rgba(251,113,133,0.25)' stroke='#fb7185' stroke-width='2'/><circle cx='62' cy='50' r='16' fill='#0f172a' stroke='#94a3b8' stroke-width='2' stroke-dasharray='3 3'/>",
            candor: "<polygon points='52,20 76,46 52,76 28,46' fill='rgba(52,211,153,0.25)' stroke='#34d399' stroke-width='2.5'/><circle cx='52' cy='46' r='6' fill='#fde047'/>",
            grateful: "<circle cx='52' cy='48' r='22' fill='rgba(52,211,153,0.18)' stroke='#34d399' stroke-width='2'/><path d='M42,46 Q52,32 62,46 Q52,64 42,46 Z' fill='#fbbf24'/>",
            credible: "<circle cx='52' cy='48' r='24' fill='rgba(56,189,248,0.2)' stroke='#38bdf8' stroke-width='2.5'/><polyline points='40,48 49,57 66,38' fill='none' stroke='#34d399' stroke-width='3.5'/>",
            diligent: "<path d='M52,24 Q64,42 64,52 A12,12 0 1,1 40,52 Q40,42 52,24 Z' fill='#38bdf8'/><line x1='30' y1='74' x2='74' y2='74' stroke='#34d399' stroke-width='3'/>",
            dormant: "<line x1='24' y1='52' x2='80' y2='52' stroke='#94a3b8' stroke-width='2.5'/><ellipse cx='52' cy='66' rx='12' ry='7' fill='#fbbf24' opacity='0.7'/>",
            skeptical: "<circle cx='52' cy='46' r='22' fill='rgba(251,113,133,0.15)' stroke='#fb7185' stroke-width='2'/><text x='52' y='54' text-anchor='middle' fill='#fb7185' font-size='24' font-weight='bold'>?</text>",
            resilient: "<path d='M52,74 Q36,48 56,24' fill='none' stroke='#34d399' stroke-width='4' stroke-linecap='round'><animate attributeName='d' values='M52,74 Q36,48 56,24;M52,74 Q64,48 48,24;M52,74 Q36,48 56,24' dur='2.5s' repeatCount='indefinite'/></path>",
            persistent: "<rect x='30' y='54' width='44' height='18' rx='3' fill='#475569'/><line x1='52' y1='22' x2='52' y2='52' stroke='#fbbf24' stroke-width='4'/>",
            vigorous: "<line x1='52' y1='76' x2='52' y2='22' stroke='#10b981' stroke-width='5'/><ellipse cx='38' cy='44' rx='12' ry='6' fill='#34d399'/><ellipse cx='66' cy='34' rx='12' ry='6' fill='#6ee7b7'/>",
            inquisitive: "<circle cx='46' cy='44' r='18' fill='rgba(56,189,248,0.2)' stroke='#38bdf8' stroke-width='2.5'/><line x1='59' y1='57' x2='76' y2='74' stroke='#fde047' stroke-width='4'/>",
            observe: "<ellipse cx='52' cy='48' rx='26' ry='14' fill='none' stroke='#38bdf8' stroke-width='2.5'/><circle cx='52' cy='48' r='8' fill='#fde047'/>",
            vague: "<circle cx='44' cy='48' r='14' fill='#64748b' opacity='0.5'/><circle cx='60' cy='46' r='16' fill='#94a3b8' opacity='0.4'/>",
            lucid: "<circle cx='52' cy='48' r='16' fill='#fbbf24'><animate attributeName='r' values='14;19;14' dur='2s' repeatCount='indefinite'/></circle><circle cx='52' cy='48' r='26' fill='none' stroke='#fde047' stroke-width='1.5' stroke-dasharray='4 4'/>",
            dispel: "<line x1='24' y1='40' x2='78' y2='40' stroke='#38bdf8' stroke-width='2.5'/><line x1='30' y1='54' x2='84' y2='54' stroke='#34d399' stroke-width='2.5'/>",
            astute: "<polygon points='52,20 74,50 52,76 30,50' fill='none' stroke='#38bdf8' stroke-width='2.5'/><circle cx='52' cy='48' r='8' fill='#34d399'/>",
            verify: "<rect x='32' y='24' width='40' height='48' rx='5' fill='#1e293b' stroke='#34d399' stroke-width='2'/><polyline points='42,48 50,56 64,40' fill='none' stroke='#34d399' stroke-width='3'/>",
            discord: "<polyline points='34,30 48,48 38,54 54,72' fill='none' stroke='#fb7185' stroke-width='3'/><polyline points='70,30 56,48 66,54 50,72' fill='none' stroke='#fb7185' stroke-width='3'/>",
            mediate: "<line x1='52' y1='22' x2='52' y2='74' stroke='#818cf8' stroke-width='2.5'/><line x1='28' y1='36' x2='76' y2='36' stroke='#34d399' stroke-width='3'/>",
            hostile: "<line x1='32' y1='28' x2='72' y2='68' stroke='#fb7185' stroke-width='3.5'/><line x1='72' y1='28' x2='32' y2='68' stroke='#fb7185' stroke-width='3.5'/>",
            eloquent: "<circle cx='38' cy='48' r='12' fill='#38bdf8'/><path d='M56,36 Q68,48 56,60' fill='none' stroke='#fde047' stroke-width='2.5'/><path d='M64,28 Q80,48 64,68' fill='none' stroke='#34d399' stroke-width='2.5'/>",
            amicable: "<circle cx='40' cy='48' r='14' fill='rgba(52,211,153,0.25)' stroke='#34d399' stroke-width='2'/><circle cx='64' cy='48' r='14' fill='rgba(56,189,248,0.25)' stroke='#38bdf8' stroke-width='2'/>",
            collaborate: "<rect x='28' y='44' width='22' height='22' rx='3' fill='#38bdf8'/><rect x='54' y='44' width='22' height='22' rx='3' fill='#34d399'/><rect x='41' y='24' width='22' height='18' rx='3' fill='#fbbf24'/>",
            cohesive: "<circle cx='52' cy='48' r='22' fill='none' stroke='#34d399' stroke-width='3'/><circle cx='52' cy='48' r='10' fill='#38bdf8'/>"
        };
        const inner = visuals[w] || ("<circle cx='52' cy='48' r='22' fill='none' stroke='" + themeColor + "' stroke-width='2.5'><animate attributeName='r' values='18;24;18' dur='2.5s' repeatCount='indefinite'/></circle><circle cx='52' cy='48' r='8' fill='#fde047'/>");
        return "<svg viewBox='0 0 104 96' width='86' height='80' style='background:#1e293b; border-radius:10px; border:1px solid #334155; flex-shrink:0;'>" + inner + "</svg>";
    }
    function formatHighlights(text, activeWordLower) {
        const rx = new RegExp('\\*\\*(.*?)\\*\\*', 'g');
        return String(text || '').replace(rx, function(_, w) {
            const clean = w.trim();
            const isNow = activeWordLower && clean.toLowerCase() === activeWordLower;
            const extraStyle = isNow ? ' style="background:#fde047; color:#0f172a; padding:1px 6px; border-radius:6px; box-shadow:0 0 12px rgba(253,224,71,0.75);"' : '';
            return '<span class="highlight-word"' + extraStyle + ' data-word="' + esc(clean) + '" onclick="showStoryWordInfo(this.getAttribute(\'data-word\'))">' + esc(clean) + '</span>';
        });
    }

    function mountStage() {
        const sec = document.getElementById('view-story');
        if (!sec) return;
        const card = sec.querySelector('.card');
        if (!card) return;

        card.innerHTML =
            '<div class="word-top">' +
                '<div>' +
                    '<h3 style="color:#c084fc;">2. 📖 Bilingual Moral Visual Story</h3>' +
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">आवाज़ के साथ लाइव शब्द-चित्र (Live Word Spotlight) और पिछली स्मृति-कड़ी (Memory Trail)।</p>' +
                '</div>' +
                '<button onclick="switchView(\'cards\')" class="step-tab" style="color:#34d399; border-color:#10b981;">3. Smart Cards ➔</button>' +
            '</div>' +
                '<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">' +
                '<select id="storyPickerSelect" onchange="loadSpecificStoryByIndex(parseInt(this.value, 10))" style="flex:2; min-width:210px; padding:10px 12px; border-radius:10px; border:1px solid #4f46e5; background:#0f172a; color:#fde047; font-size:13.5px; font-weight:600; cursor:pointer;"></select>' +
                '<button onclick="stepStoryBy(-1)" class="step-tab" style="padding:10px 12px;">⬅️ पिछली</button>' +
                '<button onclick="generateInteractiveStory()" class="btn-search" style="background:#9333ea; padding:10px 14px;">🎲 नई अनसुनी</button>' +
                '<button onclick="stepStoryBy(1)" class="step-tab" style="padding:10px 12px;">अगली ➡️</button>' +
            '</div>' +
            '<div id="visualStoryStage" style="display:none; background:linear-gradient(135deg,#1e1b4b,#0f172a); border:2px solid #6366f1; border-radius:14px; padding:16px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">' +
                    '<span id="storyTitleHeader" style="color:#fde047; font-weight:bold; font-size:14px;"></span>' +
                    '<span id="sceneBadge" style="background:rgba(99,102,241,0.25); color:#a5b4fc; border:1px solid #6366f1; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:bold;">🎬 Scene 1</span>' +
                '</div>' +
                '<div id="sceneAnimatedCanvas" style="margin-bottom:12px;"></div>' +
                '<div id="sceneSubtitleHi" style="font-size:15px; line-height:1.75; color:#ffffff; font-weight:500;"></div>' +
                '<div id="sceneSubtitleEn" style="font-size:13.5px; line-height:1.65; color:#93c5fd; margin-top:4px; font-style:italic;"></div>' +
                '<div id="sceneProgressDots" style="display:flex; gap:6px; margin-top:12px;"></div>' +
            '</div>' +
            '<div id="storyAudioControls" style="display:none; gap:8px; flex-wrap:wrap;">' +
                '<button onclick="playVisualStoryPlayer(\'hi\')" class="btn-search" style="background:#0284c7;">▶️ हिंदी में सुनें</button>' +
                '<button onclick="playVisualStoryPlayer(\'en\')" class="btn-search" style="background:#059669;">▶️ English में सुनें</button>' +
                '<button onclick="stopAllAudio(); clearStoryTimersSafe();" class="btn-del">⏹️ Stop</button>' +
            '</div>' +
            '<div id="storyBox" style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:14px; font-size:14px; line-height:1.8; color:#e2e8f0; min-height:70px;">' +
                '<span style="color:#64748b;">ऊपर "🎬 अगली नैतिक कहानी चलाएं" दबाएं—जैसे-जैसे शब्द बोला जाएगा, उसका विज़ुअल चित्र व विवरण ऊपर खुलेगा और पिछला शब्द साइड में स्मृति-कड़ी में जुड़ता जाएगा।</span>' +
            '</div>' +
            '<div id="storyWordTooltip" class="story-tooltip"></div>' +
            '<div id="storyExtractedPanel" style="display:none; background:#0f172a; border:1px solid #334155; border-radius:12px; padding:14px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">' +
                    '<strong style="color:#34d399; font-size:13.5px;">🎯 इस विज़ुअल पाठ से निकले शब्द (Extract & Master)</strong>' +
                    '<button onclick="saveAllExtractedWords(this)" class="step-tab saved-badge">★ सभी शब्द Save करें</button>' +
                '</div>' +
                '<div id="storyExtractedList" class="saved-list"></div>' +
            '</div>';
    }

    window.clearStoryTimersSafe = clearWordTimers;

    function getOrderedStoryWords() {
        const ordered = [];
        const seen = {};
        storyScenes.forEach(function(sc) {
            const combined = (sc.hi || '') + ' ' + (sc.en || '');
            const rx = new RegExp('\\*\\*(.*?)\\*\\*', 'g');
            let m;
            while ((m = rx.exec(combined)) !== null) {
                const rawW = m[1].trim();
                const low = rawW.toLowerCase();
                if (!seen[low]) {
                    seen[low] = true;
                    const found = extractedWords.find(function(x) { return x.word && x.word.toLowerCase() === low; });
                    ordered.push(found || { word: rawW, level: '', role: 'Core', root: '', hindi: '' });
                }
            }
        });
        return ordered;
    }

    function getSceneWordsOrdered(sceneObj) {
        const list = [];
        const seen = {};
        const combined = (sceneObj.hi || '') + ' ' + (sceneObj.en || '');
        const rx = new RegExp('\\*\\*(.*?)\\*\\*', 'g');
        let m;
        while ((m = rx.exec(combined)) !== null) {
            const rawW = m[1].trim();
            const low = rawW.toLowerCase();
            if (!seen[low]) {
                seen[low] = true;
                const found = extractedWords.find(function(x) { return x.word && x.word.toLowerCase() === low; });
                list.push(found || { word: rawW, level: '', role: 'Core', root: '', hindi: '' });
            }
        }
        return list;
    }
    window.renderWordSpotlight = function(activeItem, trailItems, sceneIdx) {
        const s = storyScenes[sceneIdx] || storyScenes[0];
        const stage = document.getElementById('visualStoryStage');
        stage.style.display = 'block';
        stage.style.minHeight = '230px';
        if (currentMeta) {
            document.getElementById('storyTitleHeader').innerText = '📜 ' + (currentMeta.title_hi || '') + ' (' + (currentMeta.title_en || '') + ')';
        }
        document.getElementById('sceneBadge').innerText = '🎬 Scene ' + (sceneIdx + 1) + ' / ' + storyScenes.length;

        let activeHtml = '';
        if (activeItem) {
            const bColor = activeItem.role === 'Synonym' ? '#34d399' : activeItem.role === 'Antonym' ? '#fb7185' : '#38bdf8';
            const bLabel = activeItem.role === 'Synonym' ? '🟢 Synonym' : activeItem.role === 'Antonym' ? '🔴 Antonym' : '🎯 Active Word';
            const lvl = activeItem.level ? '<span style="font-size:10px; color:#fbbf24; background:rgba(245,158,11,0.18); padding:2px 7px; border-radius:8px;">' + esc(activeItem.level) + '</span>' : '';
            const wAttr = esc(activeItem.word);
            activeHtml =
                '<div style="flex:1.1; min-width:260px; background:#0f172a; border:2px solid ' + bColor + '; border-radius:12px; padding:12px; display:flex; align-items:center; gap:12px; box-shadow:0 4px 20px rgba(0,0,0,0.4);">' +
                    getWordVisualCardSVG(activeItem.word, activeItem.role) +
                    '<div style="flex:1;">' +
                        '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">' +
                            '<strong style="color:#fde047; font-size:17px; text-transform:capitalize;">' + esc(activeItem.word) + '</strong>' +
                            lvl + '<span style="font-size:10px; color:' + bColor + '; border:1px solid ' + bColor + '; padding:1px 7px; border-radius:10px;">' + bLabel + '</span>' +
                            '<button class="mini-spk" data-word="' + wAttr + '" onclick="speakPlainText(this.getAttribute(\'data-word\'))">🔊</button>' +
                        '</div>' +
                        '<div style="color:#ffffff; font-size:13.5px; margin-top:4px; font-weight:500;">' + esc(activeItem.hindi) + '</div>' +
                        '<div style="color:#34d399; font-size:12px; margin-top:3px;">🌱 ' + esc(activeItem.root) + '</div>' +
                    '</div>' +
                '</div>';
        }

        const trailList = (trailItems || []);
        const trailHtml =
            '<div style="flex:1.2; min-width:250px; background:rgba(15,23,42,0.75); border:1px solid #334155; border-radius:12px; padding:10px; display:flex; flex-direction:column; justify-content:center;">' +
                '<div style="font-size:10.5px; color:#94a3b8; font-weight:bold; margin-bottom:6px; text-transform:uppercase;">🔗 पिछली स्मृति-कड़ी (Previous Words)</div>' +
                (trailList.length
                    ? '<div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(155px, 1fr)); gap:6px;">' +
                        trailList.map(function(t) {
                            const wAttr = esc(t.word);
                            return '<div data-word="' + wAttr + '" onclick="showStoryWordInfo(this.getAttribute(\'data-word\'))" style="background:#1e293b; border-left:3px solid #6366f1; padding:5px 8px; border-radius:6px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:6px;">' +
                                '<strong style="color:#e2e8f0; font-size:12px; text-transform:capitalize;">' + esc(t.word) + '</strong>' +
                                '<span style="color:#94a3b8; font-size:11px; text-align:right;">' + esc((t.hindi || '').split('/')[0]) + '</span>' +
                            '</div>';
                        }).join('') +
                      '</div>'
                    : '<div style="color:#64748b; font-size:12px; padding:8px 0;">जैसे-जैसे कहानी आगे बढ़ेगी, पिछले शब्द यहाँ क्रम से जुड़ते जाएंगे...</div>') +
            '</div>';

        document.getElementById('sceneAnimatedCanvas').innerHTML =
            '<div style="display:flex; gap:12px; align-items:stretch; flex-wrap:wrap;">' + activeHtml + trailHtml + '</div>';

        const activeLow = activeItem ? activeItem.word.toLowerCase() : '';
        document.getElementById('sceneSubtitleHi').innerHTML = formatHighlights(s.hi, activeLow);
        document.getElementById('sceneSubtitleEn').innerHTML = formatHighlights(s.en, activeLow);
        document.getElementById('sceneProgressDots').innerHTML = storyScenes.map(function(_, i) {
            return '<div onclick="renderStoryScene(' + i + ')" style="flex:1; height:6px; border-radius:4px; cursor:pointer; background:' + (i === sceneIdx ? '#38bdf8' : '#334155') + ';"></div>';
        }).join('');
    };

    window.renderStoryScene = function(idx) {
        if (!storyScenes.length) return;
        clearWordTimers();
        const s = storyScenes[idx] || storyScenes[0];
        const allOrdered = getOrderedStoryWords();
        const sceneWords = getSceneWordsOrdered(s);
        const lastInScene = sceneWords[sceneWords.length - 1] || allOrdered[0];
        const cutoffIdx = allOrdered.findIndex(function(x) { return lastInScene && x.word.toLowerCase() === lastInScene.word.toLowerCase(); });
        const trail = cutoffIdx > 0 ? allOrdered.slice(0, cutoffIdx) : [];
        window.renderWordSpotlight(lastInScene, trail, idx);
    };
    function renderExtractedPanel() {
        const panel = document.getElementById('storyExtractedPanel');
        const list = document.getElementById('storyExtractedList');
        if (!extractedWords.length) { panel.style.display = 'none'; return; }
        panel.style.display = 'block';
        list.innerHTML = extractedWords.map(function(item) {
            const bColor = item.role === 'Synonym' ? '#34d399' : item.role === 'Antonym' ? '#fb7185' : '#a5b4fc';
            const bLabel = item.role === 'Synonym' ? '🟢 Synonym' : item.role === 'Antonym' ? '🔴 Antonym' : '🎯 Core';
            const lvl = item.level ? '<span style="font-size:10px; color:#fbbf24; background:rgba(245,158,11,0.15); padding:1px 6px; border-radius:8px;">' + esc(item.level) + '</span>' : '';
            const wAttr = esc(item.word || '');
            return '<div class="saved-item"><div style="flex:1; cursor:pointer;" data-word="' + wAttr + '" onclick="quickSearch(this.getAttribute(\'data-word\'))">' +
                '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;"><strong style="color:white; font-size:14px; text-transform:capitalize;">' + esc(item.word) + '</strong>' +
                lvl + '<span style="font-size:10px; color:' + bColor + '; border:1px solid ' + bColor + '; padding:1px 6px; border-radius:10px;">' + bLabel + '</span></div>' +
                '<div style="color:#34d399; font-size:12px; margin-top:2px;">' + esc(item.hindi) + '</div>' +
                '<span style="display:block; font-size:11px; color:#94a3b8; margin-top:2px;">🌱 ' + esc(item.root) + '</span></div>' +
                '<button class="mini-spk" data-word="' + wAttr + '" onclick="speakPlainText(this.getAttribute(\'data-word\'))">🔊</button>' +
                '<button class="chip" data-word="' + wAttr + '" onclick="quickSearch(this.getAttribute(\'data-word\'))">Roots देखें ➔</button></div>';
        }).join('');
    }

    window.saveAllExtractedWords = function(btn) {
        if (typeof savedWords === 'undefined') return;
        extractedWords.forEach(function(item) {
            if (item.word && !savedWords.some(function(s) { return s.word.toLowerCase() === item.word.toLowerCase(); })) {
                savedWords.push({ word: item.word, hindi: item.hindi || '', personalSentence: '', fullData: null });
            }
        });
        localStorage.setItem('wordroot_saved', JSON.stringify(savedWords));
        if (typeof updateSavedUI === 'function') updateSavedUI();
        if (btn) {
            btn.innerText = '✅ सभी शब्द Saved में जुड़ गए!';
            setTimeout(function() { btn.innerText = '★ सभी शब्द Save करें'; }, 1800);
        }
    };
    
    let activeStoryIdx = 0;

    function refreshStoryDropdown() {
        const sel = document.getElementById('storyPickerSelect');
        const stories = window.CURATED_MORAL_STORIES || [];
        if (!sel || !stories.length) return;
        let readIds = [];
        try { readIds = JSON.parse(localStorage.getItem('wordroot_read_stories') || '[]'); } catch (e) {}
        sel.innerHTML = stories.map(function(st, i) {
            const doneMark = readIds.indexOf(st.id) !== -1 ? '✅ ' : '📖 ';
            return '<option value="' + i + '"' + (i === activeStoryIdx ? ' selected' : '') + '>' + (i + 1) + '. ' + doneMark + esc(st.title_hi) + ' (' + esc(st.title_en) + ')</option>';
        }).join('');
    }

    window.loadSpecificStoryByIndex = function(idx, autoSpeak) {
        if (typeof stopAllAudio === 'function') stopAllAudio();
        clearWordTimers();
        const stories = window.CURATED_MORAL_STORIES || [];
        const box = document.getElementById('storyBox');
        if (!stories.length) {
            if (box) box.innerHTML = '<span style="color:#fb7185;">stories_data.js लोड नहीं हुआ है, कृपया रिफ्रेश करें।</span>';
            return;
        }
        activeStoryIdx = ((idx % stories.length) + stories.length) % stories.length;
        const nextStory = stories[activeStoryIdx];

        let readIds = [];
        try { readIds = JSON.parse(localStorage.getItem('wordroot_read_stories') || '[]'); } catch (e) {}
        if (nextStory.id && readIds.indexOf(nextStory.id) === -1) {
            readIds.push(nextStory.id);
            localStorage.setItem('wordroot_read_stories', JSON.stringify(readIds));
        }
        localStorage.setItem('wordroot_last_story_idx', String(activeStoryIdx));
        refreshStoryDropdown();

        storyScenes = nextStory.scenes || [];
        extractedWords = nextStory.extracted || [];
        currentMeta = nextStory;
        window.storyGlossary = {};
        extractedWords.forEach(function(e) {
            if (e.word) window.storyGlossary[e.word.toLowerCase()] = { root: e.root, hindi: e.hindi };
        });

        box.innerHTML =
            '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #334155;">' +
            '<strong style="color:#fde047; font-size:15px;">📜 ' + esc(nextStory.title_hi) + ' — ' + esc(nextStory.title_en) + '</strong></div>' +
            storyScenes.map(function(s, i) {
                return '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #1e293b;">' +
                    '<div style="color:#f8fafc; font-size:14.5px;"><strong style="color:#818cf8; font-size:12px;">[' + (i + 1) + ']</strong> ' + formatHighlights(s.hi, '') + '</div>' +
                    '<div style="color:#93c5fd; font-size:13.5px; margin-top:3px; font-style:italic;">' + formatHighlights(s.en, '') + '</div></div>';
            }).join('') +
            (nextStory.moral_hi ? '<div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); padding:9px 12px; border-radius:8px; margin-top:6px;">' +
            '<div style="color:#34d399; font-weight:bold; font-size:13px;">💡 नैतिक शिक्षा: ' + esc(nextStory.moral_hi) + '</div>' +
            '<div style="color:#6ee7b7; font-size:12.5px; font-style:italic; margin-top:2px;">Moral: ' + esc(nextStory.moral_en) + '</div></div>' : '');

        const audioCtrl = document.getElementById('storyAudioControls');
        if (audioCtrl) audioCtrl.style.display = 'flex';
        window.renderStoryScene(0);
        renderExtractedPanel();
        if (autoSpeak) window.playVisualStoryPlayer('hi');
    };

    window.stepStoryBy = function(delta) {
        window.loadSpecificStoryByIndex(activeStoryIdx + delta, false);
    };

    window.generateInteractiveStory = function() {
        const stories = window.CURATED_MORAL_STORIES || [];
        if (!stories.length) return;
        let readIds = [];
        try { readIds = JSON.parse(localStorage.getItem('wordroot_read_stories') || '[]'); } catch (e) {}
        let unreadIdx = stories.findIndex(function(st) { return readIds.indexOf(st.id) === -1; });
        if (unreadIdx === -1) unreadIdx = (activeStoryIdx + 1) % stories.length;
        window.loadSpecificStoryByIndex(unreadIdx, false);
    };
        

    window.playVisualStoryPlayer = function(lang) {
        if (!storyScenes.length) return;
        if (typeof stopAllAudio === 'function') stopAllAudio();
        clearWordTimers();
        const allOrdered = getOrderedStoryWords();
        let idx = 0;

        function playStep() {
            if (idx >= storyScenes.length) {
                if (typeof window.onVisualStoryCompleted === 'function') window.onVisualStoryCompleted();
                return;
            }
            clearWordTimers();
            const sc = storyScenes[idx];
            const raw = lang === 'en' ? (sc.en || '') : (sc.hi || '');
            const cleanText = raw.split('**').join('').trim();
            const sceneWords = getSceneWordsOrdered(sc);
            const tempoEl = document.getElementById('ttsRate');
            const rate = tempoEl ? (parseFloat(tempoEl.value) || 0.92) : 0.92;
            const estTotalMs = Math.max(2500, (cleanText.length * 68) / rate);

            if (sceneWords.length) {
                sceneWords.forEach(function(wItem, wIdx) {
                    const wordPos = cleanText.toLowerCase().indexOf(wItem.word.toLowerCase());
                    const ratio = wordPos > 0 ? (wordPos / cleanText.length) : (wIdx / sceneWords.length);
                    const delayMs = wIdx === 0 ? 120 : Math.max(400, Math.floor(estTotalMs * ratio * 0.85));
                    const timerId = setTimeout(function() {
                        const globalIdx = allOrdered.findIndex(function(x) { return x.word.toLowerCase() === wItem.word.toLowerCase(); });
                        const trail = globalIdx > 0 ? allOrdered.slice(0, globalIdx) : [];
                        window.renderWordSpotlight(wItem, trail, idx);
                    }, delayMs);
                    sceneWordTimers.push(timerId);
                });
            } else {
                window.renderWordSpotlight(null, allOrdered, idx);
            }

            playTeacherClips([{ text: cleanText, pause: 850 }], function() {
                idx++;
                playStep();
            });
        }
        playStep();
    };

    window.showStoryWordInfo = function(word) {
        if (typeof speakPlainText === 'function') speakPlainText(word);
        const tip = document.getElementById('storyWordTooltip');
        if (!tip) return;
        const g = window.storyGlossary || {};
        const key = Object.keys(g).find(function(k) { return k.toLowerCase() === word.toLowerCase(); });
        const info = key ? g[key] : null;
        const wAttr = esc(word);
        tip.style.display = 'block';
        tip.innerHTML = info
            ? '💡 <strong style="color:#fde047; font-size:15px;">' + wAttr + '</strong> &nbsp;|&nbsp; 🌱 <strong>Root:</strong> ' + esc(info.root) + ' &nbsp;|&nbsp; 🇮🇳 <strong>अर्थ:</strong> ' + esc(info.hindi) + ' &nbsp;<button class="chip" data-word="' + wAttr + '" onclick="quickSearch(this.getAttribute(\'data-word\'))">पूरा विश्लेषण ➔</button>'
            : '💡 <strong style="color:#fde047;">' + wAttr + '</strong> — पूरा विवरण देखने के लिए <button class="chip" data-word="' + wAttr + '" onclick="quickSearch(this.getAttribute(\'data-word\'))">Learn में खोलें ➔</button>';
    };

    mountStage();
    const savedIdx = parseInt(localStorage.getItem('wordroot_last_story_idx') || '0', 10);
    window.loadSpecificStoryByIndex(isNaN(savedIdx) ? 0 : savedIdx, false);
})();
