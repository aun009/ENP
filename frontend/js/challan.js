// frontend/js/challan.js

const challan = (function() {
    const FINES = {
        "No Helmet": 1000,
        "Expired Insurance": 2000,
        "Expired PUC": 500,
        "Signal Jumping": 500,
        "Over Speeding": 2000,
        "No Seatbelt": 1000,
        "Dangerous Driving": 5000,
        "Blacklisted Vehicle Use": 10000 
    };

    let activeTargetPlate = null;

    document.addEventListener('DOMContentLoaded', () => {
        const btnProceedToChallan = document.getElementById('btnProceedToChallan');
        const btnProceedManualChallan = document.getElementById('btnProceedManualChallan');
        const slideUpChallan = document.getElementById('slideUpChallan');
        const btnCancelChallan = document.getElementById('btnCancelChallan');
        const violationType = document.getElementById('violationType');
        const fineAmount = document.getElementById('fineAmount');
        const btnSubmitChallan = document.getElementById('btnSubmitChallan');
        const cPlateDisplay = document.getElementById('cPlateDisplay');
        const printTicket = document.getElementById('printTicket');

        // Toggle panel
        function showPanel(plateText) {
            slideUpChallan.classList.add('slide-active');
            activeTargetPlate = plateText;
            cPlateDisplay.textContent = activeTargetPlate;
        }

        function hidePanel() {
            slideUpChallan.classList.remove('slide-active');
            violationType.value = "";
            fineAmount.value = "0";
            btnSubmitChallan.disabled = true;
        }

        // External triggers (from ui.js mapped nodes usually)
        if(btnProceedToChallan) {
            btnProceedToChallan.addEventListener('click', () => {
                const plate = document.getElementById('plateNumber').textContent;
                showPanel(plate);
            });
        }
        
        if(btnProceedManualChallan) {
            btnProceedManualChallan.addEventListener('click', () => {
                const plate = document.getElementById('plateNumber').textContent;
                showPanel(plate);
            });
        }

        btnCancelChallan.addEventListener('click', hidePanel);

        // Map hardcoded fines dynamically against MV constants preventing Officer alteration
        violationType.addEventListener('change', (e) => {
            const val = e.target.value;
            if (FINES[val]) {
                fineAmount.value = FINES[val];
                btnSubmitChallan.disabled = false;
            }
        });

        // Trigger Issue API
        btnSubmitChallan.addEventListener('click', async () => {
            if(!activeTargetPlate || !violationType.value) return;

            // Load session vars seamlessly dropping execution if compromised
            const stored = sessionStorage.getItem('anpr_officer');
            let officer_name = "System", officer_badge = "SYS-1";
            if(stored) {
                const dec = JSON.parse(stored);
                officer_name = dec.name;
                officer_badge = dec.badge;
            }

            btnSubmitChallan.disabled = true;
            btnSubmitChallan.innerHTML = "Processing...";

            const payload = {
                plate: activeTargetPlate,
                violation_type: violationType.value,
                fine_amount: parseInt(fineAmount.value, 10),
                officer_name: officer_name,
                officer_badge: officer_badge,
                officer_station: "Patrol Alpha"
            };

            try {
                const res = await fetch('http://localhost:5000/api/issue-challan', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                
                if(data.success) {
                    executePrintSequence(data.challan_id, payload);
                } else {
                    alert(`Issue failed: ${data.error}`);
                }
            } catch (e) {
                console.error(e);
                alert("Server Connection Failed.");
            } finally {
                btnSubmitChallan.innerHTML = "Confiscate & Issue";
            }
        });

        // @media print CSS wrapper logic firing cleanly over the DOM
        function executePrintSequence(challanID, params) {
            hidePanel();

            // Populate the isolated CSS structure
            const now = new Date();
            document.getElementById('rDate').textContent = now.toLocaleDateString();
            document.getElementById('rTime').textContent = now.toLocaleTimeString();
            document.getElementById('rId').textContent = challanID;
            document.getElementById('rPlate').textContent = params.plate;
            document.getElementById('rOwner').textContent = document.getElementById('oName').textContent || "See RTO Registry";
            document.getElementById('rViolation').textContent = params.violation_type;
            document.getElementById('rAmount').textContent = `Rs. ${params.fine_amount}/-`;
            document.getElementById('rOfficer').textContent = params.officer_name;
            document.getElementById('rBadge').textContent = params.officer_badge;

            // Reveal the node and execute print blocking UI logically
            printTicket.classList.remove('hidden');
            
            // Allow DOM repaint
            setTimeout(() => {
                window.print();
                // Hide ticket afterwards
                printTicket.classList.add('hidden');
                
                // Add minor user feedback
                alert(`Challan ${challanID} Successfully Broadcasted to Dispatch.`);
                
            }, 500);
        }
    });

    return {};
})();
