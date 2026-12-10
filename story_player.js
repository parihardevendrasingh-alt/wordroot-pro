(function initMoralVisualStoryModule() {
    let storyScenes = [];
    let extractedWords = [];
    let currentMeta = null;

    setInterval(function() {
        const inp = document.getElementById('storyWordsInput');
        if (inp && inp.value.indexOf('Benevolent, Eloquent') === 0) inp.value = '';
    }, 300);

    function safeJSON(raw) {
        const txt = (raw || '').split('```json').join('').split('```').join('').trim();
        try { return JSON.parse(txt); } catch (e) {
            const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
            if (a !== -1 && b !== -1) return JSON.parse(txt.slice(a, b + 1));
            throw e;
        }
    }

    function esc(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function formatHighlights(text) {
        const rx = new RegExp('\\*\\*(.*?)\\*\\*', 'g');
        return String(text || '').replace(rx, function(_, w) {
            const clean = w.trim();
            return '<span class="highlight-word" data-word="' + esc(clean) + '" onclick="showStoryWordInfo(this.getAttribute(\'data-word\'))">' + esc(clean) + '</span>';
        });
    }

    function getFallbackSVG(idx) {
        const colors = ['#38bdf8', '#34d399', '#fbbf24', '#c084fc'];
        const c = colors[idx % colors.length];
        return '<svg viewBox="0 0 340 90" width="100%" height="90">' +
            '<circle cx="170" cy="45" r="26" fill="none" stroke="' + c + '" stroke-width="3">' +
            '<animate attributeName="r" values="20;30;20" dur="3s" repeatCount="indefinite"/></circle>' +
            '<circle cx="170" cy="45" r="9" fill="' + c + '"/>' +
            '<text x="170" y="84" text-anchor="middle" fill="#94a3b8" font-size="11">Scene ' + (idx + 1) + '</text></svg>';
    }
    function mountStage() {
        const sec = document.getElementById('view-story');
        if (!sec) return;
        const card = sec.querySelector('.card');
        if (!card) return;

        card.innerHTML =
            '<div class="word-top">' +
                '<div>' +
                    '<h3 style="color:#c084fc;">2. 📖 Bilingual Moral Visual Story & Dictionary Engine</h3>' +
                    '<p style="font-size:12px; color:#94a3b8; margin-top:2px;">स्वतंत्र नैतिक लघुकथा (हिंदी + अंग्रेजी)—कहानी के अनुरूप विज़ुअल दृश्य और तीनों स्तरों के शब्द।</p>' +
                '</div>' +
                '<button onclick="switchView(\'cards\')" class="step-tab" style="color:#34d399; border-color:#10b981;">3. Smart Cards ➔</button>' +
            '</div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
                '<input type="text" id="storyWordsInput" placeholder="वैकल्पिक: कोई विषय लिखें, या खाली छोड़कर नई नैतिक कहानी चलाएं..." style="flex:1; min-width:220px; background:#0f172a; border:1px solid #334155; color:white; padding:10px 12px; border-radius:8px; font-size:13px;">' +
                '<button id="weaveBtn" onclick="generateInteractiveStory()" class="btn-search" style="background:#9333ea;">🎬 नई नैतिक कहानी बनाएं</button>' +
            '</div>' +
            '<div id="visualStoryStage" style="display:none; background:linear-gradient(135deg,#1e1b4b,#0f172a); border:2px solid #6366f1; border-radius:14px; padding:16px;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap;">' +
                    '<span id="storyTitleHeader" style="color:#fde047; font-weight:bold; font-size:14px;"></span>' +
                    '<span id="sceneBadge" style="background:rgba(99,102,241,0.25); color:#a5b4fc; border:1px solid #6366f1; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:bold;">🎬 Scene 1 / 4</span>' +
                '</div>' +
                '<div id="sceneAnimatedCanvas" style="background:rgba(15,23,42,0.85); border:1px solid #334155; border-radius:10px; padding:6px; margin-bottom:10px;"></div>' +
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
                    '<button onclick="saveAllExtractedWords(this)" class="step-tab saved-badge">★ सभी शब्द Save करें</button>' +
                '</div>' +
                '<div id="storyExtractedList" class="saved-list"></div>' +
            '</div>';
    }
    window.renderStoryScene = function(idx) {
        if (!storyScenes.length) return;
        const s = storyScenes[idx] || storyScenes[0];
        document.getElementById('visualStoryStage').style.display = 'block';
        if (currentMeta) {
            document.getElementById('storyTitleHeader').innerText = '📜 ' + (currentMeta.title_hi || '') + ' (' + (currentMeta.title_en || '') + ')';
        }
        document.getElementById('sceneBadge').innerText = '🎬 Scene ' + (idx + 1) + ' / ' + storyScenes.length;
        document.getElementById('sceneAnimatedCanvas').innerHTML = (s.svg && s.svg.indexOf('<svg') !== -1) ? s.svg : getFallbackSVG(idx);
        document.getElementById('sceneSubtitleHi').innerHTML = formatHighlights(s.hi);
        document.getElementById('sceneSubtitleEn').innerHTML = formatHighlights(s.en);
        document.getElementById('sceneRootHint').innerText = s.root_note ? ('🌱 ' + s.root_note) : '';
        document.getElementById('sceneProgressDots').innerHTML = storyScenes.map(function(_, i) {
            return '<div onclick="renderStoryScene(' + i + ')" style="flex:1; height:6px; border-radius:4px; cursor:pointer; background:' + (i === idx ? '#38bdf8' : '#334155') + ';"></div>';
        }).join('');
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
    window.generateInteractiveStory = async function() {
        if (typeof stopAllAudio === 'function') stopAllAudio();
        const inp = document.getElementById('storyWordsInput');
        const topic = inp ? inp.value.trim() : '';
        const btn = document.getElementById('weaveBtn');
        const box = document.getElementById('storyBox');
        const tip = document.getElementById('storyWordTooltip');
        const audioCtrl = document.getElementById('storyAudioControls');
        if (tip) tip.style.display = 'none';
        if (audioCtrl) audioCtrl.style.display = 'none';
        document.getElementById('visualStoryStage').style.display = 'none';
        document.getElementById('storyExtractedPanel').style.display = 'none';
        if (btn) btn.disabled = true;
        box.innerHTML = '<p style="color:#c084fc; text-align:center;">⏳ एक नई यादगार नैतिक कहानी (हिंदी + अंग्रेजी) और दृश्य तैयार हो रहे हैं...</p>';

        let usedThemes = [];
        try { usedThemes = JSON.parse(localStorage.getItem('wordroot_used_themes') || '[]'); } catch (e) {}
        const avoid = usedThemes.slice(-15).join(', ') || 'none';
        const topicRule = topic ? ('Base the story around this theme: ' + topic + '.') : 'Invent a completely fresh, heartwarming moral short story with a named human character, a real dilemma, and a memorable ending.';

        const prompt = 'Write a cohesive, unforgettable 4-scene MORAL short story in BOTH Hindi (Devanagari) and natural English. ' +
            'Avoid repeating past themes: [' + avoid + ']. ' + topicRule + ' ' +
            'Rules: 1) Story comes FIRST—never force weird or scientific words. Every scene must connect smoothly like a real story with a named protagonist. ' +
            '2) Naturally include practical Easy, Medium, and Advanced English words along with Synonyms and Antonyms that genuinely fit the story. Wrap key English words in **word** inside both hi and en sentences. ' +
            '3) For EACH scene, create a custom animated SVG in svg (<svg viewBox=\'0 0 340 90\' width=\'100%\' height=\'90\'>...</svg>) illustrating THAT EXACT SCENE with shapes, labels, and <animate> or <animateTransform>. Keep each SVG under 450 chars using single quotes. ' +
            '4) In extracted, list up to 12 key English vocabulary words used in the story with word, level (Easy/Medium/Advanced), role (Core/Synonym/Antonym), root (clean English+Hindi root, no Greek symbols), and hindi meaning. ' +
            'Return ONLY valid JSON without markdown: ' +
            '{"theme_id":"clockmaker_patience","title_hi":"घड़ीसाज़ का धैर्य","title_en":"The Clockmaker\'s Patience","moral_hi":"धैर्य कठिन समस्या सुलझा देता है।","moral_en":"Patience unravels tough problems.",' +
            '"scenes":[{"svg":"<svg viewBox=\'0 0 340 90\' width=\'100%\' height=\'90\'><circle cx=\'170\' cy=\'45\' r=\'30\' fill=\'#1e293b\' stroke=\'#38bdf8\' stroke-width=\'3\'/><line x1=\'170\' y1=\'45\' x2=\'170\' y2=\'22\' stroke=\'#fbbf24\' stroke-width=\'3\'><animateTransform attributeName=\'transform\' type=\'rotate\' from=\'0 170 45\' to=\'360 170 45\' dur=\'6s\' repeatCount=\'indefinite\'/></line></svg>","root_note":"Per (पूरा) + Severe (दृढ़)","hi":"घड़ीसाज़ कबीर ने एक टूटी हुई **intricate** घड़ी को **persevere** करते हुए सुधारना शुरू किया।","en":"Clockmaker Kabir began to **persevere** in repairing a broken **intricate** clock."}],' +
            '"extracted":[{"word":"Persevere","level":"Medium","role":"Core","root":"Per [पूरा] + Severe [दृढ़]","hindi":"दृढ़ता से लगे रहना"}]}';

        try {
            const res = await fetch('/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word: topic || 'moral_story', prompt: prompt })
            });
            const result = await res.json();
            const rawText = result.candidates[0].content.parts[0].text;
            const data = safeJSON(rawText);
            storyScenes = data.scenes || [];
            extractedWords = data.extracted || [];
            currentMeta = data;
            if (data.theme_id && usedThemes.indexOf(data.theme_id) === -1) {
                usedThemes.push(data.theme_id);
                localStorage.setItem('wordroot_used_themes', JSON.stringify(usedThemes.slice(-30)));
            }
            window.storyGlossary = {};
            extractedWords.forEach(function(e) {
                if (e.word) window.storyGlossary[e.word.toLowerCase()] = { root: e.root, hindi: e.hindi };
            });

            if (storyScenes.length) {
                window.renderStoryScene(0);
                box.innerHTML =
                    '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #334155;">' +
                    '<strong style="color:#fde047; font-size:15px;">📜 ' + esc(data.title_hi) + ' — ' + esc(data.title_en) + '</strong></div>' +
                    storyScenes.map(function(s, i) {
                        return '<div style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #1e293b;">' +
                            '<div style="color:#f8fafc; font-size:14.5px;"><strong style="color:#818cf8; font-size:12px;">[' + (i + 1) + ']</strong> ' + formatHighlights(s.hi) + '</div>' +
                            '<div style="color:#93c5fd; font-size:13.5px; margin-top:3px; font-style:italic;">' + formatHighlights(s.en) + '</div></div>';
                    }).join('') +
                    (data.moral_hi ? '<div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); padding:9px 12px; border-radius:8px; margin-top:6px;">' +
                    '<div style="color:#34d399; font-weight:bold; font-size:13px;">💡 नैतिक शिक्षा: ' + esc(data.moral_hi) + '</div>' +
                    '<div style="color:#6ee7b7; font-size:12.5px; font-style:italic; margin-top:2px;">Moral: ' + esc(data.moral_en) + '</div></div>' : '');
                if (audioCtrl) audioCtrl.style.display = 'flex';
                renderExtractedPanel();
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
        function playStep() {
            if (idx >= storyScenes.length) return;
            window.renderStoryScene(idx);
            const raw = lang === 'en' ? (storyScenes[idx].en || '') : (storyScenes[idx].hi || '');
            const cleanText = raw.split('**').join('').trim();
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
})();
