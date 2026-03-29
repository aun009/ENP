// frontend/js/history.js

const historyLog = (function() {
    
    // Globally maps into app.js 
    function addToHistoryUI(payload) {
        if(!payload || !payload.success) return;

        const historyList = document.getElementById('historyList');
        const emptyHistory = document.getElementById('emptyHistory');
        
        // Hide explicit placeholder cleanly
        if(emptyHistory) emptyHistory.classList.add('hidden');

        // Extract visually safe Strings targeting DOM rendering arrays
        const plateStr = payload.ocr.text || "NO PLATE";
        const thumbBase64 = payload.steps && payload.steps.plate_detected 
            ? `data:image/jpeg;base64,${payload.steps.plate_detected}`
            : ""; // Provide blank if error mapping failed upstream
            
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        const item = document.createElement('div');
        // Slide-in class triggers CSS animation D-03 naturally
        item.className = 'history-item slide-in';
        
        item.innerHTML = `
            ${thumbBase64 ? `<img src="${thumbBase64}" class="history-thumb" alt="thumb">` : `<div class="history-thumb bg-dark border-dashed"></div>`}
            <div class="flex-col">
                <span class="history-plate ${payload.db.flags.not_found ? 'text-red' : 'text-main'}">${plateStr}</span>
                <span class="text-xs text-muted block">${timestamp}</span>
            </div>
        `;

        // Iteration Prepends oldest history downward reliably
        historyList.prepend(item);
        
        // Ensure array caps at 50 to avoid laptop browser memory limits freezing Officer terminals
        if(historyList.children.length > 50) {
            historyList.lastChild.remove();
        }
    }

    return {
        addToHistoryUI
    }

})();
