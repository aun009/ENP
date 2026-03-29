// frontend/js/ui.js

const ui = (function() {
    
    function resetBorders() {
        for(let i=1; i<=5; i++) {
            document.getElementById(`step${i}`).className = '';
        }
        document.getElementById('notFoundOverlay').classList.add('hidden');
        document.getElementById('recordsView').classList.add('hidden');
        document.getElementById('plateHeader').classList.add('hidden'); // Optional if structured independently
        document.getElementById('mainBody').classList.remove('danger-shimmer');
        document.getElementById('violationsTable').innerHTML = '';
        document.getElementById('flagsContainer').innerHTML = '';
        document.getElementById('noViolations').classList.add('hidden');
        document.getElementById('btnProceedToChallan').classList.add('hidden');
    }

    // A private orchestrator mapped safely handling JSON rendering
    function renderResults(payload) {
        // Assume reset has wiped UI cleanly already
        document.getElementById('resultsPanel').classList.remove('hidden');
        document.getElementById('pipelineAnimation').classList.remove('hidden');

        // Extract Steps
        const stepsData = payload.steps || {};
        const stepKeys = ['grayscale', 'denoised', 'sharpened', 'enhanced', 'plate_detected'];
        
        let i = 0;
        stepKeys.forEach((key, index) => {
            if(stepsData[key]) {
                const imgEl = document.getElementById(`step${index+1}`);
                imgEl.src = `data:image/jpeg;base64,${stepsData[key]}`;
                
                // SetTimeout staggering sequence per D-03 requirement
                setTimeout(() => {
                    // Turn off previous
                    if(index > 0) document.getElementById(`step${index}`).className = 'done';
                    // Glow active
                    imgEl.className = 'glowing-blue';
                    
                    // Final payload dump rendering post-animation
                    if(index === stepKeys.length - 1) {
                        setTimeout(() => { imgEl.className = 'done'; triggerDataReveal(payload); }, 500);
                    }
                }, 500 * index);
            }
        });
    }

    function triggerDataReveal(payload) {
        document.getElementById('plateNumber').textContent = payload.ocr.text || "NO PLATE";
        document.getElementById('ocrConfidence').textContent = `${payload.ocr.confidence}%`;

        // If explicitly Not Found inside pandas dict
        if (payload.db.flags && payload.db.flags.not_found) {
            document.getElementById('notFoundOverlay').classList.remove('hidden');
            return;
        }

        document.getElementById('recordsView').classList.remove('hidden');
        document.getElementById('btnProceedToChallan').classList.remove('hidden');

        // Populate Vehicle Array securely
        const v = payload.db.vehicle || {};
        document.getElementById('vType').textContent = v.vehicle_type || 'Unknown';
        document.getElementById('vClass').textContent = v.vehicle_class || 'N/A';
        document.getElementById('vMake').textContent = v.vehicle_make || 'Unknown';
        document.getElementById('vModel').textContent = v.vehicle_model || 'Unknown';
        document.getElementById('vColor').textContent = v.vehicle_color || 'Unknown';
        document.getElementById('vReg').textContent = v.registration_date || 'Unknown';

        // Populate Owner securely
        const o = payload.db.owner || {};
        document.getElementById('oName').textContent = o.owner_name || 'Unknown';
        document.getElementById('oAge').textContent = `Age: ${o.owner_age || 'N/A'}`;
        document.getElementById('oAddress').textContent = o.owner_address || 'Unknown';
        document.getElementById('oLicense').textContent = o.license_number || 'Unknown';
        if (o.owner_photo_url) {
            document.getElementById('oPhoto').src = o.owner_photo_url;
        }

        // Violations List Arrays mapped iteratively
        const tBody = document.getElementById('violationsTable');
        const violations = payload.db.violations || [];
        
        if (violations.length === 0) {
            document.getElementById('noViolations').classList.remove('hidden');
        } else {
            violations.forEach(viol => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${viol.date}</td>
                    <td>${viol.type}</td>
                    <td>₹${viol.fine}</td>
                    <td>${viol.status}</td>
                `;
                tBody.appendChild(row);
            });
        }

        // Build Flag Pills logic cleanly
        const flagsC = document.getElementById('flagsContainer');
        const flags = payload.db.flags || {};
        const pillHTML = (text, typeClass) => `<span class="pill ${typeClass}">${text}</span>`;
        
        if(flags.insurance_expired) flagsC.innerHTML += pillHTML('Insurance Expired', 'bg-red');
        if(flags.puc_expired) flagsC.innerHTML += pillHTML('PUC Expired', 'bg-red');
        if(flags.license_expired) flagsC.innerHTML += pillHTML('License Expired', 'bg-red');
        if(flags.repeat_offender) flagsC.innerHTML += pillHTML('Repeat Offender', 'bg-red');
        
        let isClean = !(flags.insurance_expired || flags.puc_expired || flags.license_expired || flags.repeat_offender || flags.blacklisted);

        if(flags.blacklisted) {
             flagsC.innerHTML += pillHTML('BLACKLISTED', 'bg-red');
             document.getElementById('mainBody').classList.add('danger-shimmer'); // Overlay pulse
        }

        if(isClean) {
            flagsC.innerHTML += pillHTML('Clean Record', 'bg-green');
        }
    }

    return { renderResults, resetBorders };

})();
