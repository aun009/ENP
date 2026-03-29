// frontend/js/dashboard.js

document.addEventListener('DOMContentLoaded', () => {
    const tabSimulate = document.getElementById('tabSimulate');
    const tabDashboard = document.getElementById('tabDashboard');
    const scannerMode = document.getElementById('scannerMode');
    const dashboardMode = document.getElementById('dashboardMode');

    // DOM Statistics bindings
    const statTotalScans = document.getElementById('statTotalScans');
    const statClean = document.getElementById('statClean');
    const statBad = document.getElementById('statBad');
    const statTopViol = document.getElementById('statTopViol');

    // Switch functionality navigating purely via classes logically avoiding pageloads
    tabSimulate.addEventListener('click', () => {
        tabSimulate.classList.add('active');
        tabDashboard.classList.remove('active');
        
        scannerMode.classList.remove('hidden');
        dashboardMode.classList.add('hidden');
    });

    tabDashboard.addEventListener('click', async () => {
        tabDashboard.classList.add('active');
        tabSimulate.classList.remove('active');
        
        scannerMode.classList.add('hidden');
        dashboardMode.classList.remove('hidden');

        // Lazy load statistics strictly on-request preserving resources (D-02)
        try {
            statTotalScans.innerHTML = "<div class='spinner w-6 h-6 mx-auto'></div>";
            
            const res = await fetch('http://localhost:5000/api/stats');
            const data = await res.json();

            if(data.success) {
                const s = data.stats || {};
                
                // Animate numbers explicitly
                statTotalScans.textContent = s.total_scans || 0;
                statClean.textContent = s.clean_records || 0;
                
                // Tally all negative outputs for generalized bad metrics cleanly
                const violators = (s.expired_docs_found || 0) + (s.blacklisted_found || 0) + (s.violations_issued || 0);
                statBad.textContent = violators;

                // String Mapping Top Violation Name gracefully
                statTopViol.textContent = s.top_violation || "NONE YET";
            }
            
        } catch (e) {
            console.error("Dashboard XHR failure:", e);
            statTotalScans.textContent = "ERR";
            statClean.textContent = "ERR";
            statBad.textContent = "ERR";
        }
    });
});
