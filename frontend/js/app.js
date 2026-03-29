// frontend/js/app.js

document.addEventListener('DOMContentLoaded', () => {
    const btnCapture = document.getElementById('btnCapture');
    const fileFallback = document.getElementById('fileFallback');
    const loadingSpinner = document.getElementById('loadingSpinner');

    // Central API Coordinator Function
    async function processImagePayload(base64Image) {
        if(!base64Image || base64Image === "") {
            alert("No image data captured. Check camera stream.");
            return;
        }

        // Configure UI State to strictly lock
        btnCapture.disabled = true;
        loadingSpinner.classList.remove('hidden');
        
        try {
            const response = await fetch('http://localhost:5000/api/process-image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: base64Image })
            });

            const data = await response.json();

            if(response.ok && data.success) {
                // Feature Branch Phase 4: Iterate historic tracking seamlessly tracking Base64
                if(typeof historyLog !== 'undefined') historyLog.addToHistoryUI(data);

                // UI Module mapping delays visual logic natively
                ui.renderResults(data);
            } else {
                alert(`ANPR Backend Error: ${data.error || 'Unknown Pipeline Failure'}`);
            }

        } catch (error) {
            console.error(error);
            alert("Connection to ANPR Engine refused. Is Flask running on port 5000?");
        } finally {
            // Unblock UI gracefully
            loadingSpinner.classList.add('hidden');
            btnCapture.disabled = false;
        }
    }

    // Default WebCam event mapping
    btnCapture.addEventListener('click', async () => {
        if(typeof camera !== 'undefined') {
            const b64 = camera.captureBase64();
            await processImagePayload(b64);
        }
    });

    // File Input fallback mapping safely ignoring navigator overrides
    fileFallback.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if(!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            const b64 = event.target.result;
            await processImagePayload(b64);
        };
        reader.readAsDataURL(file);
    });

});
