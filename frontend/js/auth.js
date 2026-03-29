// frontend/js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    const btnLogin = document.getElementById('btnLogin');
    const officerNameInput = document.getElementById('officerName');
    const officerBadgeInput = document.getElementById('officerBadge');
    const officerPhotoInput = document.getElementById('officerPhoto');
    const loginError = document.getElementById('loginError');

    // DOM Updates
    function updateHeader(name, badge, photoUrl) {
        document.getElementById('headerOfficerName').textContent = name;
        document.getElementById('headerBadge').textContent = badge;
        
        if (photoUrl && photoUrl !== "") {
            document.getElementById('headerAvatar').src = photoUrl;
        }
    }

    function startPatrol() {
        const nameVal = officerNameInput.value.trim();
        const badgeVal = officerBadgeInput.value.trim();
        
        // Validation ensuring Strings actually compute safely
        if (nameVal.length < 2 || badgeVal.length < 2) {
            loginError.classList.remove('hidden');
            return;
        }

        loginError.classList.add('hidden');

        // Parse Photo File natively
        const file = officerPhotoInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const photoStr = e.target.result;
                sessionStorage.setItem('anpr_officer', JSON.stringify({ name: nameVal, badge: badgeVal, photo: photoStr }));
                updateHeader(nameVal, badgeVal, photoStr);
                finalizeLogin();
            };
            reader.readAsDataURL(file);
        } else {
            // Push blanks securely
            sessionStorage.setItem('anpr_officer', JSON.stringify({ name: nameVal, badge: badgeVal, photo: "" }));
            updateHeader(nameVal, badgeVal, "");
            finalizeLogin();
        }
    }

    function finalizeLogin() {
        document.getElementById('loginModal').classList.add('hidden');
        // Once session verified, boot webcam
        if (typeof camera !== 'undefined') {
            camera.initCamera();
        }
    }

    btnLogin.addEventListener('click', startPatrol);

    // Initial State Check
    const stored = sessionStorage.getItem('anpr_officer');
    if (stored) {
        try {
            const data = JSON.parse(stored);
            updateHeader(data.name, data.badge, data.photo);
            finalizeLogin();
        } catch(e) {
            document.getElementById('loginModal').classList.remove('hidden');
        }
    } else {
        document.getElementById('loginModal').classList.remove('hidden');
    }
});
