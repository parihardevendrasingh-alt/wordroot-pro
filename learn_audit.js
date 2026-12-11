(function auditLearnAndWelcome() {
    const syncBar = document.getElementById('syncProgressBar');
    if (syncBar && syncBar.parentElement && syncBar.parentElement.parentElement) {
        syncBar.parentElement.parentElement.style.display = 'none';
    }

    const pronEl = document.getElementById('hindiPron');
    if (pronEl && pronEl.innerText.indexOf('थर-मॉ-मि-टर') !== -1) {
        pronEl.innerText = '(थर्मोमीटर)';
    }

    const meanEl = document.getElementById('hindiMeaning');
    if (meanEl && meanEl.innerText.indexOf('तापमापी यंत्र') !== -1) {
        meanEl.innerText = 'थर्मामीटर (तापमान मापने का यंत्र)';
    }

    const gridEl = document.getElementById('breakdownGrid');
    if (gridEl) {
        gridEl.innerHTML = gridEl.innerHTML
            .replace(/\(Mool\)/g, '')
            .replace(/\(Aage\)/g, '')
            .replace(/\(Peeche\)/g, '');
    }

    if (typeof window.renderWordData === 'function') {
        const origRender = window.renderWordData;
        window.renderWordData = function(data) {
            if (data && data.hindi_pron) {
                data.hindi_pron = data.hindi_pron.replace(/-/g, '').trim();
            }
            origRender(data);
            const g = document.getElementById('breakdownGrid');
            if (g) {
                g.innerHTML = g.innerHTML
                    .replace(/\(Mool\)/g, '')
                    .replace(/\(Aage\)/g, '')
                    .replace(/\(Peeche\)/g, '');
            }
        };
    }
})();
